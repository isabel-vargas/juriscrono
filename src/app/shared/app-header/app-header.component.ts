import { Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionUser } from '../../core/models';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';
import { FontControlsComponent } from '../font-controls/font-controls.component';

export interface NavItem {
  label: string;
  path: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'jc-app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, BrandLogoComponent, FontControlsComponent],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.css'
})
export class AppHeaderComponent {
  readonly user = input.required<SessionUser>();
  readonly logoutRequested = output<void>();

  private readonly allNavItems: NavItem[] = [
    { label: 'Cronograma Diário', path: '/cronograma' },
    { label: 'Meu Desempenho', path: '/desempenho' },
    { label: 'Gestão de Cronograma', path: '/admin', adminOnly: true }
  ];

  protected readonly visibleNavItems = computed(() => {
    const isAdmin = this.user().role === 'admin';
    return this.allNavItems.filter((item) => !item.adminOnly || isAdmin);
  });

  protected readonly userSubtitle = computed(() => `${this.user().name} (${this.user().role})`);
}
