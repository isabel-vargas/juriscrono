import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SessionUser } from './models';

const SESSION_KEY = 'jc_session_user';
const LAST_ACTIVE_KEY = 'jc_session_last_active';
const TIMEOUT_MS = 2 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private client: SupabaseClient | null = null;
  private initPromise: Promise<SupabaseClient | null> | null = null;
  readonly currentUser = signal<SessionUser | null>(null);
  readonly feedback = signal<string>('');
  readonly isError = signal<boolean>(false);

  async init(): Promise<SupabaseClient | null> {
    if (this.client) return this.client;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const res = await fetch('/api/config', { cache: 'no-store' });
        if (!res.ok) {
          console.error(`[AuthService] /api/config retornou HTTP ${res.status}`);
        } else {
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            console.error('[AuthService] /api/config não retornou JSON. Verifique o proxy (/api) ou o deploy serverless.');
          } else {
            const cfg = await res.json();
            if (cfg?.supabaseUrl && cfg?.supabaseAnonKey) {
              this.client = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
                auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
              });
            } else {
              console.error('[AuthService] /api/config não contém supabaseUrl/supabaseAnonKey.');
            }
          }
        }
      } catch (err) {
        console.error('[AuthService] Falha ao buscar /api/config:', err);
      }

      if (this.client && !this.currentUser()) {
        const saved = this.loadSavedSession();
        if (saved) this.currentUser.set(saved);
      }
      if (!this.client) {
        this.initPromise = null;
      }
      return this.client;
    })();

    return this.initPromise;
  }

  getClient(): SupabaseClient | null {
    return this.client;
  }

  async login(email: string, password: string): Promise<boolean> {
    this.isError.set(false);
    this.feedback.set('A verificar ligação e credenciais...');
    const sb = await this.init();

    if (sb?.auth) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (!error && data?.user) {
        const user: SessionUser = {
          email: (data.user.email || email).toLowerCase(),
          name: (data.user.user_metadata?.name as string) || email,
          role: 'student'
        };
        const { data: authRow } = await sb
          .from('authorized_users')
          .select('name, role, active')
          .ilike('email', user.email)
          .maybeSingle();
        if (authRow?.active === false) {
          await sb.auth.signOut();
          this.isError.set(true);
          this.feedback.set('Seu acesso está desativado.');
          return false;
        }
        if (authRow) {
          user.name = authRow.name || user.name;
          user.role = authRow.role || 'student';
        }
        this.persistSession(user);
        this.feedback.set('');
        return true;
      }

      const { data: rpcData } = await sb.rpc('verify_local_login', { p_email: email, p_password: password });
      if (Array.isArray(rpcData) && rpcData.length > 0) {
        const row = rpcData[0];
        this.persistSession({
          email: (row.email || email).toLowerCase(),
          name: row.name || email,
          role: row.role || 'student'
        });
        this.feedback.set('');
        return true;
      }

      this.isError.set(true);
      this.feedback.set(error?.message || 'E-mail ou senha inválidos.');
      return false;
    }

    this.isError.set(true);
    this.feedback.set('Supabase não disponível em /api/config.');
    return false;
  }

  async register(name: string, email: string, password: string): Promise<boolean> {
    this.isError.set(false);
    const sb = await this.init();
    if (!sb?.auth) {
      this.isError.set(true);
      this.feedback.set('Supabase não disponível.');
      return false;
    }
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo: window.location.origin }
    });
    if (error) {
      this.isError.set(true);
      this.feedback.set(error.message);
      return false;
    }
    if (data?.session?.user) {
      this.persistSession({ email, name, role: 'student' });
      this.feedback.set('');
      return true;
    }
    this.isError.set(false);
    this.feedback.set('Conta criada! Confirme o e-mail para ativar o acesso.');
    return false;
  }

  async resetPassword(email: string): Promise<void> {
    const sb = await this.init();
    if (!sb?.auth) {
      this.isError.set(true);
      this.feedback.set('Supabase não disponível.');
      return;
    }
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/recuperar-senha.html`
    });
    this.isError.set(Boolean(error));
    this.feedback.set(error ? error.message : 'Link de recuperação enviado.');
  }

  async logout(): Promise<void> {
    if (this.client?.auth) {
      try { await this.client.auth.signOut(); } catch {}
    }
    this.currentUser.set(null);
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LAST_ACTIVE_KEY);
    } catch {}
  }

  private persistSession(user: SessionUser): void {
    this.currentUser.set(user);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
    } catch {}
  }

  private loadSavedSession(): SessionUser | null {
    try {
      const last = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
      if (last && Date.now() - last >= TIMEOUT_MS) return null;
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      return null;
    }
  }
}
