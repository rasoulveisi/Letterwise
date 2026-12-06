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
import { AuthService } from '../core/auth/auth.service';
import { ProgressApiClient } from './progress-api.client';
import { ProgressRepository } from './progress.repository';

export type SyncStatus = 'local' | 'offline' | 'pending' | 'syncing' | 'saved' | 'error';

const PUSH_DELAY_MS = 700;

@Injectable({ providedIn: 'root' })
export class ProgressSyncService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ProgressApiClient);
  private readonly repository = inject(ProgressRepository);
  private readonly pushTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly uploadingScripts = new Set<string>();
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
    loader: ({ params }) => {
      const scriptIds = new Set(this.repository.knownLocalScriptIds());
      if (params.activeScript) scriptIds.add(params.activeScript);
      return Promise.all([...scriptIds].map((scriptId) => this.readRemote(scriptId)));
    },
  });

  readonly status = computed<SyncStatus>(() => {
    if (!this.online()) return 'offline';
    if (!this.auth.signedIn()) return 'local';
    if (this.remoteProgress.isLoading()) return 'syncing';
    if (this.remoteProgress.error()) return 'error';
    return this.syncStatus();
  });

  constructor() {
    effect(() => {
      if (!this.remoteProgress.hasValue()) return;
      const snapshots = this.remoteProgress.value();
      untracked(() => {
        for (const snapshot of snapshots) {
          if (snapshot) this.mergeRemoteProgress(snapshot.scriptId, snapshot.progress);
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
    if (!this.auth.signedIn()) return;
    this.syncStatus.set('pending');
    if (this.uploadingScripts.has(scriptId)) return;

    clearTimeout(this.pushTimers.get(scriptId));
    this.pushTimers.set(
      scriptId,
      setTimeout(() => void this.pushScript(scriptId), PUSH_DELAY_MS),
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

  private mergeRemoteProgress(scriptId: string, remote: AppProgressV2 | null): void {
    const local = this.repository.loadForSync(scriptId);
    const merged = mergeProgressV2(remote, local);
    this.repository.save(scriptId, merged);
    if (!progressV2Equals(remote, merged)) {
      this.schedulePush(scriptId);
    } else if (!this.pushTimers.size && !this.uploadingScripts.size) {
      this.syncStatus.set('saved');
    }
  }

  private async pushScript(scriptId: string): Promise<void> {
    this.pushTimers.delete(scriptId);
    if (!this.auth.signedIn()) return;

    this.uploadingScripts.add(scriptId);
    this.syncStatus.set('syncing');
    let needsAnotherUpload = false;
    try {
      const sent = this.repository.loadForSync(scriptId);
      const saved = await this.api.putProgress(scriptId, sent).catch(() => null);
      const current = this.repository.load(scriptId);
      needsAnotherUpload = current.version !== 2 || !progressV2Equals(sent, current);
      if (needsAnotherUpload) return;

      if (saved?.progress) this.repository.save(scriptId, saved.progress);
      this.syncStatus.set(saved ? 'saved' : 'error');
    } catch {
      this.syncStatus.set('error');
    } finally {
      this.uploadingScripts.delete(scriptId);
      if (needsAnotherUpload) this.schedulePush(scriptId);
    }
  }
}
