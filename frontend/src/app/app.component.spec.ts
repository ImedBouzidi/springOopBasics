import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';

function storeSession(): void {
  localStorage.setItem('cc.session', JSON.stringify({
    accessToken: 'jeton-de-test',
    tokenType: 'Bearer',
    expiresIn: 3600,
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    user: {
      id: 1,
      username: 'admin',
      displayName: 'Capitaine Admin',
      role: 'ADMIN',
      roleLabel: 'Administrateur'
    }
  }));
}

describe('AppComponent', () => {
  beforeEach(async () => {
    storeSession();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  it('crée le composant', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('expose les cinq écrans dans la navigation', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance.navItems.map(item => item.label)).toEqual([
      'Tableau de bord', 'Personnel', 'Unités', 'Missions', 'Concepts'
    ]);
  });

  it('affiche la marque et l’utilisateur connecté', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand__name')?.textContent).toContain('COMMAND CENTER');
    expect(compiled.querySelector('.user-chip__name')?.textContent).toContain('Capitaine Admin');
    expect(compiled.querySelector('.user-chip__role')?.textContent).toContain('Administrateur');
  });
});
