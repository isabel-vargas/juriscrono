import { Component, computed, input, output, signal } from '@angular/core';
import { QuizQuestion } from '../../../../core/models';
import { CardComponent, FeedbackBannerComponent } from '../../../../shared';

export interface QuizSubmission {
  score: number;
  total: number;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

@Component({
  selector: 'jc-lesson-quiz',
  standalone: true,
  imports: [CardComponent, FeedbackBannerComponent],
  templateUrl: './lesson-quiz.component.html',
  styleUrl: './lesson-quiz.component.css'
})
export class LessonQuizComponent {
  readonly questions = input<QuizQuestion[]>([]);
  readonly completed = output<QuizSubmission>();

  protected readonly answers = signal<Record<number, string>>({});
  protected readonly submitted = signal(false);

  protected readonly totalQuestions = computed(() => this.questions().length);
  protected readonly answeredCount = computed(() => Object.keys(this.answers()).length);

  protected readonly score = computed(() => {
    const selected = this.answers();
    return this.questions().reduce((acc, q, idx) => {
      const choice = (selected[idx] || '').toUpperCase();
      const expected = (q.correctLetter || '').toUpperCase();
      return acc + (choice === expected ? 1 : 0);
    }, 0);
  });

  protected getLetter(option: string, optionIndex: number): string {
    const match = option.trim().match(/^([A-F])\s*[).:-]/i);
    return (match?.[1] || LETTERS[optionIndex] || 'A').toUpperCase();
  }

  protected selectOption(questionIndex: number, letter: string): void {
    if (this.submitted()) return;
    this.answers.update((prev) => ({ ...prev, [questionIndex]: letter.toUpperCase() }));
  }

  protected isCorrect(question: QuizQuestion, questionIndex: number): boolean {
    return (this.answers()[questionIndex] || '').toUpperCase() === (question.correctLetter || '').toUpperCase();
  }

  protected submitQuiz(): void {
    if (this.totalQuestions() === 0 || this.submitted()) return;
    this.submitted.set(true);
    this.completed.emit({ score: this.score(), total: this.totalQuestions() });
  }

  protected retryQuiz(): void {
    this.answers.set({});
    this.submitted.set(false);
  }
}
