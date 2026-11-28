import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { KeycloakService } from '../auth/keycloak.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  const mockKeycloak = {
    getValidToken: jasmine.createSpy('getValidToken').and.resolveTo('jwt-token-123'),
  };

  beforeEach(() => {
    mockKeycloak.getValidToken.calls.reset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: KeycloakService, useValue: mockKeycloak },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer token to backend API requests', (done) => {
    http.get(`${environment.apiUrl}/api/v1/chats`).subscribe(() => done());

    // Wait for microtask from `from(getValidToken())`
    setTimeout(() => {
      const req = httpMock.expectOne(`${environment.apiUrl}/api/v1/chats`);
      expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-123');
      req.flush([]);
    });
  });

  it('should not attach Bearer token to external URLs', () => {
    http.get('https://example.com/health').subscribe();

    const req = httpMock.expectOne('https://example.com/health');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    expect(mockKeycloak.getValidToken).not.toHaveBeenCalled();
    req.flush({});
  });
});
