import { Component, computed, input } from '@angular/core';

export type BadgeVariant = 'royal' | 'emerald' | 'mustard' | 'slate' | 'rose';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  royal: 'bg-royal/10 text-royal',
  emerald: 'bg-emerald-100 text-emerald-800',
  mustard: 'bg-amber-100 text-amber-900',
  slate: 'bg-slate-100 text-slate-700',
  rose: 'bg-rose-50 text-rose-700'
};

@Component({
  selector: 'jc-badge',
  standalone: true,
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.css'
})
export class BadgeComponent {
  readonly variant = input<BadgeVariant>('royal');
  protected readonly badgeClass = computed(
    () => `inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full ${VARIANT_CLASSES[this.variant()]}`
  );
}
