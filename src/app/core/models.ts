export type UserRole = 'admin' | 'student';

export interface SessionUser {
  email: string;
  name: string;
  role: UserRole;
}

export interface LegalRefItem {
  kind: 'lei' | 'sumula' | 'jurisprudencia' | 'planalto';
  label: string;
  citation: string;
  url: string;
  note: string;
}

export interface LegalArticle {
  heading: string;
  text: string;
}

export interface QuizQuestion {
  numero: number;
  question: string;
  options: string[];
  correctLetter: string;
  correctAnswer: string;
  explanation?: string;
}

export interface LessonItem {
  id?: number | string;
  dia: number;
  diaSemana?: string;
  title: string;
  subject: string;
  releaseDate: string;
  summary: string;
  legalText: string;
  legalArticles: LegalArticle[];
  legalLinks: LegalRefItem[];
  videoTitle: string;
  videoUrl: string;
  slidesTitle: string;
  slidesUrl: string;
  quiz: QuizQuestion[];
}

export interface ScoreRecord {
  subject: string;
  releaseDate: string;
  score: number;
  savedAt: string;
}
