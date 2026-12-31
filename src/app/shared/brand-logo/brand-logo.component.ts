import { Component, input } from '@angular/core';

@Component({
  selector: 'jc-brand-logo',
  standalone: true,
  templateUrl: './brand-logo.component.html',
  styleUrl: './brand-logo.component.css'
})
export class BrandLogoComponent {
  readonly title = input('JurisCrono LMS');
  readonly subtitle = input('');
  readonly size = input<'sm' | 'lg'>('sm');
  readonly variant = input<'dark' | 'light'>('dark');
}
