import { Component, ElementRef, HostListener, input, signal, viewChild } from '@angular/core';

@Component({
  selector: 'jc-fullscreen-frame',
  standalone: true,
  templateUrl: './fullscreen-frame.component.html',
  styleUrl: './fullscreen-frame.component.css'
})
export class FullscreenFrameComponent {
  readonly title = input.required<string>();
  readonly externalUrl = input('');
  readonly externalLabel = input('Abrir em nova aba');
  readonly iconClass = input('fa-solid fa-expand');
  readonly heightClass = input('aspect-video');

  private readonly frameContainer = viewChild<ElementRef<HTMLElement>>('frameContainer');
  protected readonly isFullscreen = signal(false);

  @HostListener('document:fullscreenchange')
  protected onFullscreenChange(): void {
    const el = this.frameContainer()?.nativeElement;
    this.isFullscreen.set(Boolean(el && document.fullscreenElement === el));
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.isFullscreen() && !document.fullscreenElement) {
      this.isFullscreen.set(false);
    }
  }

  protected async toggleFullscreen(): Promise<void> {
    const el = this.frameContainer()?.nativeElement;
    if (!el) return;

    if (this.isFullscreen()) {
      if (document.fullscreenElement === el && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
          return;
        } catch {}
      }
      this.isFullscreen.set(false);
      return;
    }

    if (el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        this.isFullscreen.set(true);
        return;
      } catch {}
    }

    // Fallback visual caso o navegador bloqueie ou não suporte Fullscreen API
    this.isFullscreen.set(true);
  }
}
