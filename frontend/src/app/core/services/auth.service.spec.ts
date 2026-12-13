import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthSession } from '../models/auth.model';
import { AuthService } from './auth.service';

const SESSION: AuthSession = {
  accessToken: 'header.payload.signature',
  tokenType: 'Bearer',
  expiresIn: 28800,
  expiresAt: new Date(Date.now() + 28_800_000).toISOString(),
  user: {
    id: 1,
    username: 'admin',
    displayName: 'Capitaine Admin',
    role: 'ADMIN',
    roleLabel: 'Administrateur'
  }
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('stocke la session après un login réussi', () => {
    let received: AuthSession | undefined;

    service.login({ username: 'admin', password: 'Admin@2026' })
      .subscribe(session => received = session);

    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'admin', password: 'Admin@2026' });

    request.flush(SESSION);

    expect(received).toEqual(SESSION);
    expect(service.isAuthenticated()).toBeTrue();
    expect(service.user()?.displayName).toBe('Capitaine Admin');
    expect(JSON.parse(localStorage.getItem('cc.session')!)).toEqual(SESSION);
  });

  it('révoque puis efface la session au logout', () => {
    service.login({ username: 'admin', password: 'Admin@2026' }).subscribe();
    http.expectOne('/api/auth/login').flush(SESSION);

    service.logout().subscribe();

    const request = http.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(service.isAuthenticated()).toBeFalse();
    expect(service.session()).toBeNull();
    expect(localStorage.getItem('cc.session')).toBeNull();
  });

  it('ignore une session expirée stockée dans le navigateur', () => {
    http.verify();
    TestBed.resetTestingModule();
    localStorage.setItem('cc.session', JSON.stringify({
      ...SESSION,
      expiresAt: new Date(Date.now() - 1000).toISOString()
    }));

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    const fresh = TestBed.inject(AuthService);

    expect(fresh.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('cc.session')).toBeNull();
  });
});
