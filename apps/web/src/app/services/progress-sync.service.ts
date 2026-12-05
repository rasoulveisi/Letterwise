import {
  computed,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  resource,
  type Signal,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent, map, merge, of } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { mergeProgressV2, progressV2Equals, type AppProgressV2 } from '@letterwise/progress/domain';
import { AuthService } from './auth.service';
import { ProgressApiClient } from './progress-api.client';
import { ProgressRepository } from './progress.repository';

export type SyncStatus = 'local' | 'offline' | 'pending' | 'syncing' | 'saved' | 'error';

@Injectable({ providedIn: 'root' })
export class ProgressSyncService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ProgressApiClient);
  private readonly repository = inject(ProgressRepository);
  private readonly pushTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly activeScript = signal<Signal<string | undefined> | undefined>(undefined);
  private readonly browser = isPlatformBrowser(this.platformId);
  private readonly online = toSignal(
    this.browser
      ? merge(
          fromEvent(globalThis, 'online').pipe(map(() => true)),
          fromEvent(globalThis, 'offline').pipe(map(() => false)),
        )
      : of(true),
    { initialValue: globalThis.navigator?.onLine !== false },
  );
  private readonly syncStatus = signal<SyncStatus>('local');

  private readonly remoteProgress = resource({
    params: () => {
      if (!this.browser || !this.online() || !this.auth.signedIn()) return undefined;
      return { activeScript: this.activeScript()?.() };
    },
    loader: async ({ params, abortSignal }) => {
      const scripts = this.repository.knownLocalScriptIds();
      const active = params.activeScript;
      const primary = active ? [await this.readRemote(active)] : [];
      const otherScripts = scripts.filter((scriptId) => scriptId !== active);
      return abortSignal.aborted
        ? []
        : [
            ...primary,
            ...(await Promise.all(otherScripts.map((scriptId) => this.readRemote(scriptId)))),
          ];
    },
  });

  readonly status = computed<SyncStatus>(() => {
    if (!this.online()) return 'offline';
    if (!this.auth.signedIn()) return 'local';
    if (this.remoteProgress.isLoading()) return 'syncing';
    if (this.remoteProgress.error()) return 'error';
    return this.syncStatus();
  });
  readonly statusLabel = computed(() => {
    const labels: Record<SyncStatus, string> = {
      local: 'Local',
      offline: 'Offline',
      pending: 'Pending',
      syncing: 'Syncing',
      saved: 'Saved',
      error: 'Pending',
    };
    return labels[this.status()];
  });

  constructor() {
    effect(() => {
      if (!this.remoteProgress.hasValue()) return;
      const snapshots = this.remoteProgress.value();
      untracked(() => {
        for (const snapshot of snapshots) {
          if (snapshot) this.saveRemote(snapshot.scriptId, snapshot.progress);
        }
        if (snapshots.includes(null)) this.syncStatus.set('error');
      });
    });
  }

  connectScript(scriptId: Signal<string | undefined>): () => void {
    this.activeScript.set(scriptId);
    return () => {
      if (this.activeScript() === scriptId) this.activeScript.set(undefined);
    };
  }

  schedulePush(scriptId: string): void {
    if (!this.auth.signedIn()) {
      return;
    }
    this.syncStatus.set('pending');
    const existing = this.pushTimers.get(scriptId);
    if (existing) {
      clearTimeout(existing);
    }
    this.pushTimers.set(
      scriptId,
      setTimeout(() => void this.pushScript(scriptId), 700),
    );
  }

  private async readRemote(scriptId: string) {
    try {
      const response = await this.api.getProgress(scriptId);
      return { scriptId, progress: response.progress };
    } catch {
      return null;
    }
  }

  private saveRemote(scriptId: string, remote: AppProgressV2 | null): void {
    const local = this.repository.loadForSync(scriptId);
    const merged = mergeProgressV2(remote, local);
    this.repository.saveCanonical(scriptId, merged);
    if (!progressV2Equals(remote, merged)) {
      void this.pushScript(scriptId);
    } else {
      this.syncStatus.set('saved');
    }
  }

  private async pushScript(scriptId: string): Promise<void> {
    if (!this.auth.signedIn()) {
      return;
    }
    this.syncStatus.set('syncing');
    try {
      const local = this.repository.loadForSync(scriptId);
      const saved = await this.api.putProgress(scriptId, local);
      if (saved.progress) {
        this.repository.saveCanonical(scriptId, saved.progress);
      }
      this.syncStatus.set('saved');
    } catch {
      this.syncStatus.set('error');
    }
  }
}
