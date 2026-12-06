import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { isKnownScriptId } from '../../learning/script-registry';
import { ProgressService } from '../../progress/progress.service';
import { ScriptContextService } from './script-context.service';
import { PageNavBackController } from './page-nav-back.controller';
import { PageNav } from './page-nav/page-nav';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-script-shell',
  imports: [RouterOutlet, PageNav, RouterLink, RouterLinkActive],
  host: {
    class: 'flex min-h-0 flex-1 flex-col overflow-hidden',
  },
  templateUrl: './script-shell.html',
  providers: [ScriptContextService, ProgressService, PageNavBackController],
})
export class ScriptShell {
  private readonly router = inject(Router);
  private readonly ctx = inject(ScriptContextService);

  constructor() {
    effect(() => {
      const id = this.ctx.scriptId();
      if (id && !isKnownScriptId(id)) {
        void this.router.navigate(['/']);
      }
    });
  }
}
