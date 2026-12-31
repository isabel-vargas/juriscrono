import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { BrandLogoComponent, FeedbackBannerComponent, FontControlsComponent } from '../../shared';

@Component({
  selector: 'jc-login-view',
  standalone: true,
  imports: [FormsModule, BrandLogoComponent, FeedbackBannerComponent, FontControlsComponent],
  templateUrl: './login.view.html',
  styleUrl: './login.view.css'
})
export class LoginView {
  protected readonly auth = inject(AuthService);
  protected readonly mode = signal<'login' | 'register' | 'forgot'>('login');
  protected readonly loading = signal(false);
  protected name = '';
  protected email = '';
  protected password = '';

  async submitLogin(): Promise<void> {
    this.loading.set(true);
    try { await this.auth.login(this.email.trim().toLowerCase(), this.password); } finally { this.loading.set(false); }
  }
  async submitRegister(): Promise<void> {
    this.loading.set(true);
    try { await this.auth.register(this.name.trim(), this.email.trim().toLowerCase(), this.password); } finally { this.loading.set(false); }
  }
  async submitForgot(): Promise<void> {
    await this.auth.resetPassword(this.email.trim().toLowerCase());
  }
}
