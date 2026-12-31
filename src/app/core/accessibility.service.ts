import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'jc_font_scale';

@Injectable({ providedIn: 'root' })
export class AccessibilityService {
  readonly scale = signal<number>(this.loadInitialScale());

  private loadInitialScale(): number {
    try {
      const val = Number(localStorage.getItem(STORAGE_KEY));
      if (!Number.isNaN(val) && val >= 80 && val <= 150) {
        this.applyDomScale(val);
        return val;
      }
    } catch {}
    return 100;
  }

  adjust(delta: number): void {
    const next = Math.min(150, Math.max(80, this.scale() + delta));
    this.scale.set(next);
    this.applyDomScale(next);
    try { localStorage.setItem(STORAGE_KEY, String(next)); } catch {}
  }

  reset(): void {
    this.scale.set(100);
    this.applyDomScale(100);
    try { localStorage.setItem(STORAGE_KEY, '100'); } catch {}
  }

  private applyDomScale(pct: number): void {
    document.documentElement.style.setProperty('--jc-font-scale', String(pct / 100));
  }
}
