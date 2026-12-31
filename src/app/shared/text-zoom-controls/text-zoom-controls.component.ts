import { Component, input, model } from '@angular/core';

@Component({
  selector: 'jc-text-zoom-controls',
  standalone: true,
  templateUrl: './text-zoom-controls.component.html',
  styleUrl: './text-zoom-controls.component.css'
})
export class TextZoomControlsComponent {
  readonly zoom = model<number>(100);
  readonly min = input(80);
  readonly max = input(200);
  readonly step = input(15);
  readonly label = input('Zoom do texto');

  protected adjust(delta: number): void {
    const next = Math.min(this.max(), Math.max(this.min(), this.zoom() + delta));
    this.zoom.set(next);
  }

  protected reset(): void {
    this.zoom.set(100);
  }
}
