import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LessonItem, QuizQuestion } from '../../../../core/models';
import { CardComponent, FeedbackBannerComponent } from '../../../../shared';

export interface QuizSavePayload {
  dia: number;
  questions: QuizQuestion[];
}

export interface EditableQuizQuestion {
  uid: number;
  question: string;
  options: string[];
  correctLetter: string;
  explanation: string;
}

type EditorMode = 'manual' | 'json';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

@Component({
  selector: 'jc-admin-quiz-editor',
  standalone: true,
  imports: [FormsModule, CardComponent, FeedbackBannerComponent],
  templateUrl: './admin-quiz-editor.component.html',
  styleUrl: './admin-quiz-editor.component.css'
})
export class AdminQuizEditorComponent {
  readonly lessons = input<LessonItem[]>([]);
  readonly selectedLesson = input<LessonItem | null>(null);
  readonly feedback = input('');
  readonly isError = input(false);
  readonly saveRequested = output<QuizSavePayload>();

  protected quizDia = 1;
  protected quizJson = '[]';
  protected readonly mode = signal<EditorMode>('manual');
  protected readonly manualQuestions = signal<EditableQuizQuestion[]>([]);
  protected readonly localError = signal('');

  private nextUid = 1;
  private hasInitialLoad = false;

  constructor() {
    effect(() => {
      const active = this.selectedLesson();
      if (active) {
        this.quizDia = active.dia;
        this.applyQuestions(active.quiz || []);
        this.hasInitialLoad = true;
        this.localError.set('');
      }
    });

    effect(() => {
      const list = this.lessons();
      if (!this.hasInitialLoad && list.length > 0) {
        const first = list.find((l) => Number(l.dia) === Number(this.quizDia)) || list[0];
        this.quizDia = first.dia;
        this.applyQuestions(first.quiz || []);
        this.hasInitialLoad = true;
      }
    });
  }

  protected getLetter(index: number): string {
    return OPTION_LETTERS[index] || String.fromCharCode(65 + index);
  }

  protected setMode(target: EditorMode): void {
    if (target === this.mode()) return;

    if (target === 'json') {
      const serialized = this.buildQuizQuestionsFromManual();
      this.quizJson = JSON.stringify(serialized, null, 2);
      this.localError.set('');
      this.mode.set('json');
      return;
    }

    // json -> manual
    try {
      const parsed = JSON.parse(this.quizJson);
      if (!Array.isArray(parsed)) {
        this.localError.set('O JSON deve ser uma lista (array) de questões.');
        return;
      }
      this.manualQuestions.set(parsed.map((q) => this.toEditableQuestion(q)));
      this.localError.set('');
      this.mode.set('manual');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      this.localError.set(`Corrija o JSON antes de voltar ao modo manual: ${msg}`);
    }
  }

  protected loadQuizForDay(diaVal: number | string): void {
    const d = Number(diaVal);
    this.quizDia = d;
    const lesson = this.lessons().find((l) => Number(l.dia) === d);
    this.applyQuestions(lesson?.quiz || []);
    this.hasInitialLoad = true;
    this.localError.set('');
  }

  protected addQuestion(): void {
    const newItem: EditableQuizQuestion = {
      uid: this.nextUid++,
      question: '',
      options: ['', '', '', ''],
      correctLetter: 'A',
      explanation: ''
    };

    if (this.mode() === 'manual') {
      this.manualQuestions.update((prev) => [...prev, newItem]);
      this.localError.set('');
      return;
    }

    let list: QuizQuestion[] = [];
    try { list = JSON.parse(this.quizJson); } catch { list = []; }
    list.push({
      numero: list.length + 1,
      question: '',
      options: ['A) ', 'B) ', 'C) ', 'D) '],
      correctLetter: 'A',
      correctAnswer: '',
      explanation: ''
    });
    this.quizJson = JSON.stringify(list, null, 2);
    this.localError.set('');
  }

  protected removeQuestion(index: number): void {
    this.manualQuestions.update((prev) => prev.filter((_, i) => i !== index));
    this.localError.set('');
  }

  protected updateQuestionText(index: number, value: string): void {
    this.manualQuestions.update((prev) =>
      prev.map((q, i) => (i === index ? { ...q, question: value } : q))
    );
  }

  protected updateExplanation(index: number, value: string): void {
    this.manualQuestions.update((prev) =>
      prev.map((q, i) => (i === index ? { ...q, explanation: value } : q))
    );
  }

  protected updateCorrectLetter(index: number, letter: string): void {
    this.manualQuestions.update((prev) =>
      prev.map((q, i) => (i === index ? { ...q, correctLetter: letter } : q))
    );
  }

  protected updateOptionText(qIndex: number, oIndex: number, value: string): void {
    this.manualQuestions.update((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const options = q.options.map((opt, j) => (j === oIndex ? value : opt));
        return { ...q, options };
      })
    );
  }

  protected addOption(qIndex: number): void {
    this.manualQuestions.update((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length >= OPTION_LETTERS.length) return q;
        return { ...q, options: [...q.options, ''] };
      })
    );
  }

  protected removeOption(qIndex: number, oIndex: number): void {
    this.manualQuestions.update((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length <= 2) return q;
        const options = q.options.filter((_, j) => j !== oIndex);
        const currentCorrectIdx = OPTION_LETTERS.indexOf(q.correctLetter.toUpperCase());
        const nextCorrectIdx = currentCorrectIdx >= options.length ? 0 : Math.max(0, currentCorrectIdx);
        return {
          ...q,
          options,
          correctLetter: this.getLetter(nextCorrectIdx)
        };
      })
    );
  }

  protected submitQuiz(): void {
    if (this.mode() === 'manual') {
      const questions = this.buildQuizQuestionsFromManual();
      const emptyIdx = questions.findIndex((q) => !q.question.trim());
      if (emptyIdx >= 0) {
        this.localError.set(`Preencha o enunciado da Questão ${emptyIdx + 1}.`);
        return;
      }
      this.quizJson = JSON.stringify(questions, null, 2);
      this.localError.set('');
      this.saveRequested.emit({ dia: Number(this.quizDia), questions });
      return;
    }

    try {
      const list = JSON.parse(this.quizJson) as QuizQuestion[];
      if (!Array.isArray(list)) {
        this.localError.set('O JSON deve ser uma lista (array) de questões.');
        return;
      }
      this.manualQuestions.set(list.map((q) => this.toEditableQuestion(q)));
      this.localError.set('');
      this.saveRequested.emit({ dia: Number(this.quizDia), questions: list });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      this.localError.set(`JSON inválido: ${msg}`);
    }
  }

  private applyQuestions(list: QuizQuestion[]): void {
    this.manualQuestions.set(list.map((q) => this.toEditableQuestion(q)));
    this.quizJson = JSON.stringify(list, null, 2);
  }

  private toEditableQuestion(raw: Partial<QuizQuestion>): EditableQuizQuestion {
    const rawOptions = Array.isArray(raw.options) && raw.options.length > 0
      ? raw.options
      : ['', '', '', ''];
    const cleanedOptions = rawOptions.map((opt) =>
      String(opt ?? '').replace(/^[A-F]\s*[).:-]\s*/i, '')
    );
    const rawLetter = String(raw.correctLetter || 'A').toUpperCase();
    const validIdx = OPTION_LETTERS.indexOf(rawLetter);
    const correctLetter = validIdx >= 0 && validIdx < cleanedOptions.length ? rawLetter : 'A';

    return {
      uid: this.nextUid++,
      question: String(raw.question || ''),
      options: cleanedOptions,
      correctLetter,
      explanation: String(raw.explanation || '')
    };
  }

  private buildQuizQuestionsFromManual(): QuizQuestion[] {
    return this.manualQuestions().map((q, qIdx) => {
      const formattedOptions = q.options.map((text, oIdx) => `${this.getLetter(oIdx)}) ${text.trim()}`);
      const correctIdx = OPTION_LETTERS.indexOf(q.correctLetter.toUpperCase());
      return {
        numero: qIdx + 1,
        question: q.question.trim(),
        options: formattedOptions,
        correctLetter: q.correctLetter.toUpperCase(),
        correctAnswer: formattedOptions[correctIdx >= 0 ? correctIdx : 0] || '',
        explanation: q.explanation.trim()
      };
    });
  }
}
