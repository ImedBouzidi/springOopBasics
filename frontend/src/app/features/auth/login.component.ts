import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { extractApiError } from '../../core/http/api-error.util';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

/**
 * Écran de connexion.
 *
 * <p>Le formulaire est réactif : les règles sont dans le TypeScript, pas dans
 * le HTML. En cas d'échec, on affiche le message renvoyé par l'API (toujours
 * le même format {@code ApiError}).</p>
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly expired = this.route.snapshot.queryParamMap.has('expired');

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: session => {
        this.loading.set(false);
        this.notifications.success(`Bienvenue, ${session.user.displayName}`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: error => {
        this.loading.set(false);
        const apiError = extractApiError(error);
        this.errorMessage.set(apiError?.message ?? 'Connexion impossible : vérifiez le serveur Spring Boot.');
      }
    });
  }

  fillDemo(username: string, password: string): void {
    this.form.setValue({ username, password });
    this.errorMessage.set(null);
  }
}
