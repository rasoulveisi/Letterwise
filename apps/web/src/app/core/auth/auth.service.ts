import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Session } from '@supabase/supabase-js';
import { Observable } from 'rxjs';
import { SupabaseBrowserFactory } from './supabase-browser.factory';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseBrowserFactory);

  private readonly authSession = toSignal(
    new Observable<Session | null>((subscriber) => {
      const client = this.supabase.getClient();
      if (!client) {
        subscriber.complete();
        return;
      }

      const { data } = client.auth.onAuthStateChange((_event, session) => subscriber.next(session));
      return () => data.subscription.unsubscribe();
    }),
    { initialValue: null },
  );

  private readonly session = linkedSignal(() => this.authSession());
  readonly accessToken = computed(() => this.session()?.access_token ?? null);
  readonly signedIn = computed(() => this.session() !== null);

  async signInWithGoogle(): Promise<void> {
    const client = this.supabase.getClient();
    if (!client) {
      return;
    }
    await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: globalThis.location?.href,
      },
    });
  }

  async signOut(): Promise<void> {
    const client = this.supabase.getClient();
    this.session.set(null);
    await client?.auth.signOut();
  }

  async refreshSession(): Promise<boolean> {
    const client = this.supabase.getClient();
    if (!client) {
      return false;
    }
    const { data, error } = await client.auth.refreshSession();
    this.session.set(data.session);
    return !error && !!data.session;
  }
}
