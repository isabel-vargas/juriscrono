import { Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { ScheduleService } from './core/schedule.service';
import { LoginView } from './features/auth/login.view';
import { AppHeaderComponent } from './shared';

@Component({
  selector: 'jc-root',
  standalone: true,
  imports: [RouterOutlet, LoginView, AppHeaderComponent],
  templateUrl: './app.root.html',
  styleUrl: './app.root.css'
})
export class AppRoot {
  protected readonly auth = inject(AuthService);
  private readonly schedule = inject(ScheduleService);

  constructor() {
    void this.auth.init();
    effect(() => {
      if (this.auth.currentUser()) {
        void this.schedule.loadAll();
      }
    });
  }
}
