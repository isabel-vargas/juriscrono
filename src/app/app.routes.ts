import { Routes } from '@angular/router';
import { ScheduleView } from './features/schedule/schedule.view';
import { ScoresView } from './features/scores/scores.view';
import { AdminView } from './features/admin/admin.view';

export const appRoutes: Routes = [
  { path: '', redirectTo: 'cronograma', pathMatch: 'full' },
  { path: 'cronograma', component: ScheduleView },
  { path: 'desempenho', component: ScoresView },
  { path: 'admin', component: AdminView },
  { path: 'admin/editar/:dia', component: AdminView },
  { path: '**', redirectTo: 'cronograma' }
];
