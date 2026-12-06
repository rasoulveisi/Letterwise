import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PageNavBackController } from '../page-nav-back.controller';
import { ProgressSyncService, type SyncStatus } from '../../../progress/progress-sync.service';

const SYNC_LABELS: Record<SyncStatus, string> = {
  local: 'Local',
  offline: 'Offline',
  pending: 'Pending',
  syncing: 'Syncing',
  saved: 'Saved',
  error: 'Pending',
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-page-nav',
  imports: [RouterLink],
  templateUrl: './page-nav.html',
})
export class PageNav {
  protected readonly navBack = inject(PageNavBackController);
  protected readonly auth = inject(AuthService);
  private readonly sync = inject(ProgressSyncService);
  protected readonly signInLabel = computed(() =>
    this.auth.signedIn() ? SYNC_LABELS[this.sync.status()] : 'Sign in',
  );

  protected toggleAuth(): void {
    if (this.auth.signedIn()) {
      void this.auth.signOut();
      return;
    }
    void this.auth.signInWithGoogle();
  }
}
