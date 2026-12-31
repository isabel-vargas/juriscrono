import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AuthService } from '../../../../core/auth.service';
import { LessonItem } from '../../../../core/models';
import { ScheduleService } from '../../../../core/schedule.service';
import { BadgeComponent, BrDatePipe, CardComponent, ModalShellComponent, TextZoomControlsComponent } from '../../../../shared';
import { LegalReadingComponent } from '../legal-reading/legal-reading.component';
import { LessonQuizComponent, QuizSubmission } from '../lesson-quiz/lesson-quiz.component';
import { LessonResourcesComponent } from '../lesson-resources/lesson-resources.component';

type LessonTab = 'content' | 'resources' | 'quiz';

@Component({
  selector: 'jc-lesson-modal',
  standalone: true,
  imports: [
    BadgeComponent,
    BrDatePipe,
    CardComponent,
    ModalShellComponent,
    TextZoomControlsComponent,
    LegalReadingComponent,
    LessonResourcesComponent,
    LessonQuizComponent
  ],
  templateUrl: './lesson-modal.component.html',
  styleUrl: './lesson-modal.component.css'
})
export class LessonModalComponent {
  private readonly auth = inject(AuthService);
  private readonly schedule = inject(ScheduleService);

  readonly lesson = input.required<LessonItem>();
  readonly closed = output<void>();
  readonly editRequested = output<LessonItem>();

  protected readonly activeTab = signal<LessonTab>('content');
  protected readonly textZoom = signal<number>(100);
  protected readonly canEdit = computed(() => this.auth.currentUser()?.role === 'admin');
  protected readonly subtitle = computed(
    () => `Dia ${this.lesson().dia} • ${this.lesson().subject}`
  );

  protected readonly tabs: { id: LessonTab; label: string }[] = [
    { id: 'content', label: 'Resumo & Lei' },
    { id: 'resources', label: 'Vídeo & PDF' },
    { id: 'quiz', label: 'Quiz' }
  ];

  protected onQuizCompleted(result: QuizSubmission): void {
    void this.schedule.saveQuizAttempt(this.lesson(), result.score, result.total);
  }
}
