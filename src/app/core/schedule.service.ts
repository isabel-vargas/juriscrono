import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { LegalRefItem, LessonItem, QuizQuestion, ScoreRecord } from './models';

export interface UpsertLessonPayload {
  id?: number | string;
  dia: number;
  title: string;
  subject: string;
  releaseDate: string;
  summary: string;
  legalText: string;
  legalLinks: LegalRefItem[];
  videoUrl: string;
  slidesUrl: string;
  slidesTitle: string;
}

@Injectable({ providedIn: 'root' })
export class ScheduleService {
  private readonly auth = inject(AuthService);
  readonly lessons = signal<LessonItem[]>([]);
  readonly scores = signal<Record<string, ScoreRecord>>({});
  readonly sourceLabel = signal<string>('Aguardando banco');
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string>('');

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    this.sourceLabel.set('Carregando...');

    try {
      const sb = await this.auth.init();
      if (!sb) {
        this.sourceLabel.set('Supabase indisponível');
        this.errorMessage.set('Não foi possível inicializar o Supabase via /api/config.');
        return;
      }

      const { data: aulas, error } = await sb.from('aulas').select('*').order('dia', { ascending: true });
      if (error || !Array.isArray(aulas)) {
        const details = error?.message || 'Resposta inválida ao consultar public.aulas.';
        console.error('[ScheduleService] Erro ao carregar aulas:', details);
        this.sourceLabel.set('Erro Supabase');
        this.errorMessage.set(`Erro ao carregar aulas: ${details}`);
        return;
      }

      const { data: questoes, error: quizErr } = await sb
        .from('quiz_questoes')
        .select('*')
        .order('numero_questao', { ascending: true });
      if (quizErr) {
        console.warn('[ScheduleService] Erro ao carregar questões do quiz:', quizErr.message);
      }

      const byDia: Record<number, QuizQuestion[]> = {};
      (questoes || []).forEach((q: any) => {
        const dia = Number(q.aula_dia);
        if (!byDia[dia]) byDia[dia] = [];
        const opts = Array.isArray(q.options) ? q.options : [];
        const idx = ['A', 'B', 'C', 'D'].indexOf(String(q.correct_answer || 'A').toUpperCase());
        byDia[dia].push({
          numero: q.numero_questao,
          question: q.question,
          options: opts,
          correctLetter: q.correct_answer || 'A',
          correctAnswer: opts[idx >= 0 ? idx : 0] || '',
          explanation: q.explanation || ''
        });
      });

      this.lessons.set(
        aulas.map((row: any) => ({
          id: row.id,
          dia: Number(row.dia),
          diaSemana: row.dia_semana || '',
          title: row.tema || `Dia ${row.dia} — ${row.disciplina}`,
          subject: row.disciplina || '',
          releaseDate: row.data || '',
          summary: row.conteudo || '',
          legalText: row.leitura_legal || '',
          legalArticles: row.leitura_legal ? [{ heading: row.disciplina || 'Normas', text: row.leitura_legal }] : [],
          legalLinks: Array.isArray(row.legal_links) ? row.legal_links : [],
          videoTitle: `Videoaula — Dia ${row.dia}`,
          videoUrl: row.video_sugerido || '',
          slidesTitle: row.slides_title || '',
          slidesUrl: row.slides_url || '',
          quiz: byDia[Number(row.dia)] || []
        }))
      );
      this.sourceLabel.set('Supabase (public.aulas)');

      const email = this.auth.currentUser()?.email;
      if (email) {
        const { data: sc, error: scErr } = await sb.from('user_scores').select('*').ilike('user_email', email);
        if (scErr) {
          console.warn('[ScheduleService] Erro ao carregar notas:', scErr.message);
        }
        const map: Record<string, ScoreRecord> = {};
        (sc || []).forEach((s: any) => {
          map[s.lesson_title] = {
            subject: s.subject || '',
            releaseDate: s.release_date || '',
            score: Number(s.score) || 0,
            savedAt: s.saved_at || ''
          };
        });
        this.scores.set(map);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[ScheduleService] Exceção ao carregar dados:', err);
      this.sourceLabel.set('Erro Supabase');
      this.errorMessage.set(`Erro ao carregar aulas: ${msg}`);
    } finally {
      this.loading.set(false);
    }
  }

  async saveQuizAttempt(lesson: LessonItem, score: number, total: number): Promise<void> {
    const sb = await this.auth.init();
    const email = this.auth.currentUser()?.email;
    if (!sb || !email) return;

    const nowStr = new Date().toLocaleString('pt-BR');
    await sb.from('quiz_attempts').insert({
      user_email: email,
      lesson_title: lesson.title,
      score,
      total,
      answers: []
    });
    await sb.from('user_scores').upsert(
      {
        user_email: email,
        lesson_title: lesson.title,
        subject: lesson.subject,
        release_date: lesson.releaseDate || null,
        score,
        saved_at: nowStr
      },
      { onConflict: 'user_email,lesson_title' }
    );
    this.scores.update((prev) => ({
      ...prev,
      [lesson.title]: { subject: lesson.subject, releaseDate: lesson.releaseDate, score, savedAt: nowStr }
    }));
  }

  async saveStandaloneQuiz(dia: number, questions: QuizQuestion[]): Promise<{ ok: boolean; message: string }> {
    const sb = await this.auth.init();
    if (!sb) return { ok: false, message: 'Supabase não conectado.' };
    const lesson = this.lessons().find((l) => Number(l.dia) === Number(dia));
    const { data: quizRow, error: qErr } = await sb
      .from('quizzes')
      .upsert(
        {
          aula_dia: dia,
          data: lesson?.releaseDate || new Date().toISOString().slice(0, 10),
          dia_semana: lesson?.diaSemana || 'Segunda-feira',
          disciplina: lesson?.subject || 'Direito',
          tema: lesson?.title || `Dia ${dia}`,
          leitura_legal: lesson?.legalText || '',
          total_questoes: questions.length
        },
        { onConflict: 'aula_dia' }
      )
      .select('id')
      .single();

    if (qErr || !quizRow?.id) {
      return { ok: false, message: qErr?.message || 'Falha ao salvar quiz.' };
    }

    await sb.from('quiz_questoes').delete().eq('aula_dia', dia);
    const rows = questions.map((q, i) => ({
      quiz_id: quizRow.id,
      aula_dia: dia,
      numero_questao: i + 1,
      question: q.question,
      options: q.options,
      correct_answer: q.correctLetter,
      explanation: q.explanation || ''
    }));
    const { error: insErr } = await sb.from('quiz_questoes').insert(rows);
    if (insErr) return { ok: false, message: insErr.message };
    await this.loadAll();
    return { ok: true, message: `Quiz do Dia ${dia} salvo (${rows.length} questões).` };
  }

  async upsertLesson(payload: UpsertLessonPayload): Promise<{ ok: boolean; message: string }> {
    const sb = await this.auth.init();
    if (!sb) return { ok: false, message: 'Supabase não conectado.' };

    const row = {
      dia: payload.dia,
      data: payload.releaseDate,
      disciplina: payload.subject,
      tema: payload.title,
      conteudo: payload.summary,
      leitura_legal: payload.legalText,
      legal_links: payload.legalLinks,
      video_sugerido: payload.videoUrl,
      slides_url: payload.slidesUrl,
      slides_title: payload.slidesTitle
    };

    const res = payload.id !== undefined && payload.id !== null && payload.id !== ''
      ? await sb.from('aulas').update(row).eq('id', payload.id)
      : await sb.from('aulas').upsert(row, { onConflict: 'dia' });

    if (res.error) return { ok: false, message: res.error.message };
    await this.loadAll();
    return { ok: true, message: payload.id ? 'Aula atualizada no Supabase.' : 'Aula salva no Supabase.' };
  }

  async deleteLesson(lesson: LessonItem): Promise<{ ok: boolean; message: string }> {
    const sb = await this.auth.init();
    if (!sb) return { ok: false, message: 'Supabase não conectado.' };
    const query = lesson.id !== undefined && lesson.id !== null
      ? sb.from('aulas').delete().eq('id', lesson.id)
      : sb.from('aulas').delete().eq('dia', lesson.dia);
    const { error } = await query;
    if (error) return { ok: false, message: error.message };
    await this.loadAll();
    return { ok: true, message: `Aula "${lesson.title}" removida.` };
  }
}
