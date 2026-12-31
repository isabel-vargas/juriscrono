import { Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'jc-modal-shell',
  standalone: true,
  templateUrl: './modal-shell.component.html',
  styleUrl: './modal-shell.component.css'
})
export class ModalShellComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (document.fullscreenElement || document.querySelector('.jc-fullscreen-active')) {
      return;
    }
    this.closed.emit();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
