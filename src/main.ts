import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { AppRoot } from './app/app.root';
import { appRoutes } from './app/app.routes';

bootstrapApplication(AppRoot, {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(appRoutes)
  ]
}).catch((err) => console.error(err));
