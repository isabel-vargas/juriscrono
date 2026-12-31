import { Component, input, output } from '@angular/core';
import { LessonItem } from '../../../../core/models';
import { BadgeComponent, BrDatePipe } from '../../../../shared';

@Component({
  selector: 'jc-lesson-card',
  standalone: true,
  imports: [BadgeComponent, BrDatePipe],
  templateUrl: './lesson-card.component.html',
  styleUrl: './lesson-card.component.css'
})
export class LessonCardComponent {
  readonly lesson = input.required<LessonItem>();
  readonly canEdit = input(false);
  readonly opened = output<LessonItem>();
  readonly editRequested = output<LessonItem>();
}
