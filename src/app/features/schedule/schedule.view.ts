import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LessonItem } from '../../core/models';
import { ScheduleService } from '../../core/schedule.service';
import { BadgeVariant, FeedbackBannerComponent, PageHeaderComponent } from '../../shared';
import { LessonCardComponent } from './components/lesson-card/lesson-card.component';
import { LessonModalComponent } from './components/lesson-modal/lesson-modal.component';

@Component({
  selector: 'jc-schedule-view',
  standalone: true,
  imports: [PageHeaderComponent, FeedbackBannerComponent, LessonCardComponent, LessonModalComponent],
  templateUrl: './schedule.view.html',
  styleUrl: './schedule.view.css'
})
export class ScheduleView {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly schedule = inject(ScheduleService);
  protected readonly selectedLesson = signal<LessonItem | null>(null);

  protected readonly isAdmin = computed(() => this.auth.currentUser()?.role === 'admin');

  protected readonly sourceBadgeVariant = computed<BadgeVariant>(() => {
    if (this.schedule.errorMessage()) return 'rose';
    if (this.schedule.loading()) return 'mustard';
    return 'emerald';
  });

  protected readonly visibleLessons = computed(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const admin = this.isAdmin();
    return this.schedule.lessons().filter((l) => {
      if (admin || !l.releaseDate) return true;
      const normalized = String(l.releaseDate).trim().slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized <= today : true;
    });
  });

  protected openEdit(lesson: LessonItem): void {
    this.selectedLesson.set(null);
    void this.router.navigate(['/admin/editar', lesson.dia]);
  }
}
