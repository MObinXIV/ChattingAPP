import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { KeycloakService } from './core/auth/keycloak.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly keycloakService = inject(KeycloakService);
  protected readonly keycloakConfig = environment.keycloak;

  protected retryAuth(): void {
    void this.keycloakService.init();
  }
}
