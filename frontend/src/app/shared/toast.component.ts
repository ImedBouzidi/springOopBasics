import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificationService } from '../core/services/notification.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of notifications.toasts(); track toast.id) {
        <div class="toast" [class.toast--success]="toast.type === 'success'"
             [class.toast--error]="toast.type === 'error'"
             [class.toast--info]="toast.type === 'info'">
          <span class="toast__dot"></span>
          <p>{{ toast.message }}</p>
          <button type="button" class="toast__close" (click)="notifications.dismiss(toast.id)"
                  aria-label="Fermer">×</button>
        </div>
      }
    </div>
  `
})
export class ToastComponent {
  readonly notifications = inject(NotificationService);
}
