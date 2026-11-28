import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthStatus, AuthUser, KeycloakService } from './core/auth/keycloak.service';

describe('App', () => {
  const statusSignal = signal<AuthStatus>('initializing');
  const errorSignal = signal<string | null>(null);
  const userSignal = signal<AuthUser | null>(null);

  const mockKeycloakService = {
    status: statusSignal,
    errorMessage: errorSignal,
    currentUser: userSignal,
    init: jasmine.createSpy('init').and.resolveTo(),
  };

  beforeEach(async () => {
    statusSignal.set('initializing');
    errorSignal.set(null);
    userSignal.set(null);

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: KeycloakService, useValue: mockKeycloakService },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show loading state while initializing', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Connecting to chat...');
  });

  it('should show error state and allow retry when auth fails', () => {
    statusSignal.set('error');
    errorSignal.set('Keycloak offline');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Authentication Unavailable');
    expect(compiled.textContent).toContain('Keycloak offline');

    const retryBtn = compiled.querySelector('button.retry-btn') as HTMLButtonElement;
    retryBtn.click();
    expect(mockKeycloakService.init).toHaveBeenCalled();
  });
});
