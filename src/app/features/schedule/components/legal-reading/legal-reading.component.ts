import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LegalRefItem } from '../../../../core/models';
import { BadgeComponent, CardComponent } from '../../../../shared';

@Component({
  selector: 'jc-legal-reading',
  standalone: true,
  imports: [BadgeComponent, CardComponent],
  templateUrl: './legal-reading.component.html',
  styleUrl: './legal-reading.component.css'
})
export class LegalReadingComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly legalText = input('');
  readonly legalLinks = input<LegalRefItem[]>([]);
  readonly zoom = input(100);

  protected readonly formattedLegalHtml = computed<SafeHtml | null>(() => {
    const raw = (this.legalText() || '').trim();
    if (!raw) return null;

    // Remove sufixo textual final tipo " — [Planalto] ..." se existir
    const withoutSuffix = raw.replace(/\s+—\s+\[Planalto\][\s\S]*$/i, '').trim();

    // Se já contém tags HTML de código/lei, remove elementos/atributos perigosos antes de renderizar
    const hasHtmlTags = /<\/?(div|h[1-6]|p|span|br|strong|em|ul|ol|li)\b/i.test(withoutSuffix);
    if (hasHtmlTags) {
      const cleaned = withoutSuffix
        .replace(/<(script|iframe|object|embed|style)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(script|iframe|object|embed|style)\b[^>]*\/?>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1=$2#$2');
      return this.sanitizer.bypassSecurityTrustHtml(cleaned);
    }

    // Caso seja texto simples, converte quebras de linha em parágrafos seguros
    const escaped = withoutSuffix
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n{2,}/g, '</p><p>')
      .replace(/\n/g, '<br>');
    return this.sanitizer.bypassSecurityTrustHtml(`<p>${escaped}</p>`);
  });

  protected getKindLabel(kind: LegalRefItem['kind']): string {
    const labels: Record<LegalRefItem['kind'], string> = {
      lei: 'Lei',
      sumula: 'Súmula',
      jurisprudencia: 'Jurisprudência',
      planalto: 'Planalto'
    };
    return labels[kind] || kind;
  }
}
