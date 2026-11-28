import { Injectable, computed, signal } from '@angular/core';
import Keycloak, { KeycloakTokenParsed } from 'keycloak-js';
import { environment } from '../../../environments/environment';

export type AuthStatus = 'initializing' | 'authenticated' | 'error';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  username: string;
  initials: string;
}

interface ChatTokenParsed extends KeycloakTokenParsed {
  given_name?: string;
  family_name?: string;
  name?: string;
  email?: string;
  preferred_username?: string;
  nickname?: string;
}

@Injectable({
  providedIn: 'root',
})
export class KeycloakService {
  private keycloakInstance: Keycloak | null = null;
  private refreshIntervalId: ReturnType<typeof setInterval> | null = null;

  readonly status = signal<AuthStatus>('initializing');
  readonly errorMessage = signal<string | null>(null);
  readonly currentUser = signal<AuthUser | null>(null);

  readonly isAuthenticated = computed(() => this.status() === 'authenticated');
  readonly userId = computed(() => this.currentUser()?.id ?? '');

  get keycloak(): Keycloak {
    if (!this.keycloakInstance) {
      this.keycloakInstance = new Keycloak({
        url: environment.keycloak.url,
        realm: environment.keycloak.realm,
        clientId: environment.keycloak.clientId,
      });
    }
    return this.keycloakInstance;
  }

  async init(): Promise<void> {
    this.status.set('initializing');
    this.errorMessage.set(null);

    try {
      const authenticated = await this.keycloak.init({
        onLoad: 'login-required',
        checkLoginIframe: false,
        pkceMethod: 'S256',
      });

      if (!authenticated) {
        this.status.set('error');
        this.errorMessage.set('Authentication did not complete. Please sign in again.');
        return;
      }

      this.syncUserFromToken();
      this.status.set('authenticated');
      this.startTokenRefreshLoop();
    } catch (error) {
      const details =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : 'Check that Keycloak is running and the realm/client are configured.';
      this.status.set('error');
      this.errorMessage.set(
        `Could not connect to Keycloak (${environment.keycloak.url}/realms/${environment.keycloak.realm}). ${details}`
      );
    }
  }

  async getValidToken(): Promise<string | undefined> {
    if (!this.keycloakInstance?.authenticated) {
      return undefined;
    }
    try {
      await this.keycloakInstance.updateToken(30);
    } catch {
      await this.keycloakInstance.login();
      return undefined;
    }
    return this.keycloakInstance.token;
  }

  get token(): string | undefined {
    return this.keycloakInstance?.token;
  }

  async logout(): Promise<void> {
    this.stopTokenRefreshLoop();
    if (this.keycloakInstance) {
      await this.keycloakInstance.logout({
        redirectUri: window.location.origin,
      });
    }
  }

  async accountManagement(): Promise<void> {
    if (this.keycloakInstance) {
      await this.keycloakInstance.accountManagement();
    }
  }

  private syncUserFromToken(): void {
    const parsed = this.keycloak.tokenParsed as ChatTokenParsed | undefined;
    if (!parsed?.sub) {
      this.currentUser.set(null);
      return;
    }

    const firstName = parsed.given_name ?? parsed.nickname ?? '';
    const lastName = parsed.family_name ?? '';
    const fullName =
      parsed.name?.trim() ||
      [firstName, lastName].filter(Boolean).join(' ').trim() ||
      parsed.preferred_username ||
      parsed.email ||
      'User';
    const email = parsed.email ?? '';
    const username = parsed.preferred_username ?? email;

    const parts = fullName.split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : fullName.slice(0, 2).toUpperCase();

    this.currentUser.set({
      id: parsed.sub,
      firstName,
      lastName,
      fullName,
      email,
      username,
      initials,
    });
  }

  private startTokenRefreshLoop(): void {
    this.stopTokenRefreshLoop();
    this.refreshIntervalId = setInterval(() => {
      this.keycloakInstance?.updateToken(60).catch(() => {
        // Silent background refresh failure will be handled on next API request
      });
    }, 30_000);
  }

  private stopTokenRefreshLoop(): void {
    if (this.refreshIntervalId !== null) {
      clearInterval(this.refreshIntervalId);
      this.refreshIntervalId = null;
    }
  }
}
