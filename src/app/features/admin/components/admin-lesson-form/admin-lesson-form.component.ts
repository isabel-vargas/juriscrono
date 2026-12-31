import { Component, effect, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LegalRefItem, LessonItem } from '../../../../core/models';
import { UpsertLessonPayload } from '../../../../core/schedule.service';
import { CardComponent, FeedbackBannerComponent } from '../../../../shared';

@Component({
  selector: 'jc-admin-lesson-form',
  standalone: true,
  imports: [FormsModule, CardComponent, FeedbackBannerComponent],
  templateUrl: './admin-lesson-form.component.html',
  styleUrl: './admin-lesson-form.component.css'
})
export class AdminLessonFormComponent {
  readonly editingLesson = input<LessonItem | null>(null);
  readonly nextAvailableDia = input(1);
  readonly feedback = input('');
  readonly isError = input(false);
  readonly saveRequested = output<UpsertLessonPayload>();
  readonly cancelRequested = output<void>();

  protected editingId: number | string | null = null;
  protected dia = 1;
  protected title = '';
  protected subject = '';
  protected releaseDate = new Date().toISOString().slice(0, 10);
  protected summary = '';
  protected videoUrl = '';
  protected slidesUrl = '';
  protected legalText = '';
  protected refKind: LegalRefItem['kind'] = 'sumula';
  protected refLabel = '';
  protected refUrl = '';

  constructor() {
    effect(() => {
      const lesson = this.editingLesson();
      if (lesson) {
        this.editingId = lesson.id ?? null;
        this.dia = lesson.dia;
        this.title = lesson.title;
        this.subject = lesson.subject;
        this.releaseDate = lesson.releaseDate || new Date().toISOString().slice(0, 10);
        this.summary = lesson.summary;
        this.videoUrl = lesson.videoUrl || '';
        this.slidesUrl = lesson.slidesUrl || '';
        this.legalText = lesson.legalText || '';
        const firstRef = lesson.legalLinks?.[0];
        this.refKind = firstRef?.kind || 'sumula';
        this.refLabel = firstRef?.label || '';
        this.refUrl = firstRef?.url || '';
      } else if (this.editingId !== null) {
        this.resetFields(this.nextAvailableDia());
      }
    });
  }

  protected onCancel(): void {
    this.resetFields(this.nextAvailableDia());
    this.cancelRequested.emit();
  }

  protected submitLesson(): void {
    const links: LegalRefItem[] = this.refLabel || this.refUrl
      ? [{ kind: this.refKind, label: this.refLabel, citation: '', url: this.refUrl, note: '' }]
      : [];
    const linkedSummary = links.map((r) => `[${r.kind}] ${r.label} ${r.url}`).join(' | ');
    const combinedLegal = [this.legalText, linkedSummary].filter(Boolean).join(' — ');

    const nextDia = this.editingId !== null
      ? Number(this.dia)
      : (Number(this.dia) || this.nextAvailableDia());

    this.saveRequested.emit({
      id: this.editingId ?? undefined,
      dia: nextDia,
      title: this.title,
      subject: this.subject,
      releaseDate: this.releaseDate,
      summary: this.summary,
      legalText: combinedLegal,
      legalLinks: links,
      videoUrl: this.videoUrl,
      slidesUrl: this.slidesUrl,
      slidesTitle: `Slides — ${this.title}`
    });
  }

  private resetFields(nextDia: number): void {
    this.editingId = null;
    this.dia = nextDia;
    this.title = '';
    this.subject = '';
    this.summary = '';
    this.videoUrl = '';
    this.slidesUrl = '';
    this.legalText = '';
    this.refLabel = '';
    this.refUrl = '';
  }
}
