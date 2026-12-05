import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PageNavBackController } from '../../services/page-nav-back.controller';
import { ProgressSyncService } from '../../services/progress-sync.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-page-nav',
  imports: [RouterLink],
  templateUrl: './page-nav.html',
})
export class PageNav {
  protected readonly navBack = inject(PageNavBackController);
  protected readonly auth = inject(AuthService);
  protected readonly sync = inject(ProgressSyncService);

  protected toggleAuth(): void {
    if (this.auth.signedIn()) {
      void this.auth.signOut();
      return;
    }
    void this.auth.signInWithGoogle();
  }
}
