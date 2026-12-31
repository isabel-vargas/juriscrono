import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'jc-card',
  standalone: true,
  templateUrl: './card.component.html',
  styleUrl: './card.component.css'
})
export class CardComponent {
  readonly accent = input(false);
  readonly padded = input(true);

  protected readonly cardClass = computed(() => {
    const border = this.accent() ? 'border-royal/25' : 'border-slate-200';
    const padding = this.padded() ? 'p-6 space-y-4' : 'overflow-hidden';
    return `bg-white rounded-xl border ${border} ${padding}`;
  });
}
