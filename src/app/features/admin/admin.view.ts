import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LessonItem } from '../../core/models';
import { ScheduleService, UpsertLessonPayload } from '../../core/schedule.service';
import { PageHeaderComponent, FeedbackBannerComponent } from '../../shared';
import { AdminLessonFormComponent } from './components/admin-lesson-form/admin-lesson-form.component';
import { AdminLessonsTableComponent } from './components/admin-lessons-table/admin-lessons-table.component';
import { AdminQuizEditorComponent, QuizSavePayload } from './components/admin-quiz-editor/admin-quiz-editor.component';

@Component({
  selector: 'jc-admin-view',
  standalone: true,
  imports: [
    PageHeaderComponent,
    FeedbackBannerComponent,
    AdminLessonsTableComponent,
    AdminQuizEditorComponent,
    AdminLessonFormComponent
  ],
  templateUrl: './admin.view.html',
  styleUrl: './admin.view.css'
})
export class AdminView implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly schedule = inject(ScheduleService);

  protected readonly editingLesson = signal<LessonItem | null>(null);
  protected readonly feedback = signal('');
  protected readonly feedbackError = signal(false);
  protected readonly quizFeedback = signal('');
  protected readonly quizError = signal(false);

  protected readonly nextAvailableDia = computed(
    () => this.schedule.lessons().reduce((m, l) => Math.max(m, l.dia || 0), 0) + 1
  );

  private pendingDiaParam: number | null = null;

  constructor() {
    effect(() => {
      const list = this.schedule.lessons();
      if (this.pendingDiaParam !== null && list.length > 0) {
        const found = list.find((l) => Number(l.dia) === this.pendingDiaParam);
        if (found) {
          this.startEdit(found, false);
          this.pendingDiaParam = null;
        }
      }
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const rawDia = params.get('dia');
      if (rawDia) {
        const d = Number(rawDia);
        const found = this.schedule.lessons().find((l) => Number(l.dia) === d);
        if (found) {
          this.startEdit(found, false);
        } else {
          this.pendingDiaParam = d;
        }
      }
    });
  }

  protected startEdit(lesson: LessonItem, navigate = true): void {
    this.editingLesson.set(lesson);
    this.feedbackError.set(false);
    this.feedback.set(`Editando "${lesson.title}".`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (navigate) {
      void this.router.navigate(['/admin/editar', lesson.dia]);
    }
  }

  protected cancelEdit(): void {
    this.editingLesson.set(null);
    this.feedbackError.set(false);
    this.feedback.set('Edição cancelada.');
    void this.router.navigate(['/admin']);
  }

  protected async removeLesson(lesson: LessonItem): Promise<void> {
    const res = await this.schedule.deleteLesson(lesson);
    this.feedbackError.set(!res.ok);
    this.feedback.set(res.message);
    if (this.editingLesson()?.id === lesson.id) {
      this.cancelEdit();
    }
  }

  protected async saveQuiz(payload: QuizSavePayload): Promise<void> {
    const res = await this.schedule.saveStandaloneQuiz(payload.dia, payload.questions);
    this.quizError.set(!res.ok);
    this.quizFeedback.set(res.message);
  }

  protected async saveLesson(payload: UpsertLessonPayload): Promise<void> {
    const res = await this.schedule.upsertLesson(payload);
    this.feedbackError.set(!res.ok);
    this.feedback.set(res.message);
    if (res.ok) {
      this.editingLesson.set(null);
      void this.router.navigate(['/admin']);
    }
  }
}
