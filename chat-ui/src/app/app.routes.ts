import { Routes } from '@angular/router';
import { MainChatComponent } from './features/chat/pages/main-chat/main-chat.component';

export const routes: Routes = [
  {
    path: '',
    component: MainChatComponent,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
