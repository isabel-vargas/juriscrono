import { Component, inject } from '@angular/core';
import { AccessibilityService } from '../../core/accessibility.service';

@Component({
  selector: 'jc-font-controls',
  standalone: true,
  templateUrl: './font-controls.component.html',
  styleUrl: './font-controls.component.css'
})
export class FontControlsComponent {
  protected readonly a11y = inject(AccessibilityService);
}
