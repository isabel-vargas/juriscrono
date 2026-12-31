import { Component, input } from '@angular/core';
import { BadgeComponent, BadgeVariant } from '../badge/badge.component';

@Component({
  selector: 'jc-page-header',
  standalone: true,
  imports: [BadgeComponent],
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.css'
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly badge = input('');
  readonly badgeVariant = input<BadgeVariant>('emerald');
}
