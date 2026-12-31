import { Component, computed, input } from '@angular/core';

export type FeedbackTone = 'info' | 'success' | 'error';

const TONE_CLASSES: Record<FeedbackTone, string> = {
  info: 'text-royal',
  success: 'text-emerald-700',
  error: 'text-rose-600'
};

@Component({
  selector: 'jc-feedback-banner',
  standalone: true,
  templateUrl: './feedback-banner.component.html',
  styleUrl: './feedback-banner.component.css'
})
export class FeedbackBannerComponent {
  readonly message = input('');
  readonly tone = input<FeedbackTone>('info');

  protected readonly textClass = computed(
    () => `text-xs font-semibold ${TONE_CLASSES[this.tone()]}`
  );
}
