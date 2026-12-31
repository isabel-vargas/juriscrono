import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'brDate',
  standalone: true
})
export class BrDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    const raw = (value ?? '').trim();
    if (!raw) return '';

    // Já está em formato brasileiro (dd/MM/yyyy ou dd/MM/yyyy HH:mm...)
    if (/^\d{2}\/\d{2}\/\d{4}/.test(raw)) {
      return raw;
    }

    // ISO yyyy-MM-dd (com ou sem horário/timezone) — evita deslocamento de fuso horário
    const isoDate = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDate) {
      const [, year, month, day] = isoDate;
      return `${day}/${month}/${year}`;
    }

    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('pt-BR');
    }

    return raw;
  }
}
