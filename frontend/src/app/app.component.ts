import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { AuthService } from './core/services/auth.service';
import { ExecutionWorkflowComponent } from './shared/workflow/execution-workflow.component';
import { WorkflowService } from './shared/workflow/workflow.service';
import { ToastComponent } from './shared/toast.component';

interface NavItem {
  path: string;
  code: string;
  label: string;
  hint: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastComponent, ExecutionWorkflowComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly workflow = inject(WorkflowService);
  readonly demoMode = environment.demoMode;
  private readonly router = inject(Router);

  readonly menuOpen = signal(false);
  readonly loggingOut = signal(false);

  readonly today = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
  }).format(new Date());

  readonly initials = computed(() => {
    const name = this.auth.user()?.displayName ?? '';
    return name
      .split(/\s+/)
      .filter(Boolean)
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  });

  readonly navItems: NavItem[] = [
    { path: '/dashboard', code: 'TB', label: 'Tableau de bord', hint: 'Vue d’ensemble' },
    { path: '/personnel', code: 'PI', label: 'Personnel', hint: 'Effectifs & grades' },
    { path: '/units', code: 'UN', label: 'Unités', hint: 'Bases & régiments' },
    { path: '/missions', code: 'MI', label: 'Missions', hint: 'Opérations & affectations' },
    { path: '/concepts', code: 'CO', label: 'Concepts', hint: 'POO, IoC, JPA, structures' }
  ];

  logout(): void {
    if (this.loggingOut()) {
      return;
    }
    this.loggingOut.set(true);
    // Le service révoque le jeton côté API puis nettoie le stockage local.
    this.auth.logout().subscribe({
      next: () => this.afterLogout(),
      error: () => this.afterLogout()
    });
  }

  private afterLogout(): void {
    this.loggingOut.set(false);
    this.menuOpen.set(false);
    this.router.navigate(['/login']);
  }
}
