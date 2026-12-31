import { Component, input, output } from '@angular/core';
import { LessonItem } from '../../../../core/models';
import { BrDatePipe, CardComponent } from '../../../../shared';

@Component({
  selector: 'jc-admin-lessons-table',
  standalone: true,
  imports: [BrDatePipe, CardComponent],
  templateUrl: './admin-lessons-table.component.html',
  styleUrl: './admin-lessons-table.component.css'
})
export class AdminLessonsTableComponent {
  readonly lessons = input<LessonItem[]>([]);
  readonly editRequested = output<LessonItem>();
  readonly deleteRequested = output<LessonItem>();
}
