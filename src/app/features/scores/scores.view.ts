import { Component, inject } from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { ScheduleService } from '../../core/schedule.service';
import { BrDatePipe, CardComponent, PageHeaderComponent } from '../../shared';

@Component({
  selector: 'jc-scores-view',
  standalone: true,
  imports: [KeyValuePipe, BrDatePipe, CardComponent, PageHeaderComponent],
  templateUrl: './scores.view.html',
  styleUrl: './scores.view.css'
})
export class ScoresView {
  protected readonly schedule = inject(ScheduleService);
}
