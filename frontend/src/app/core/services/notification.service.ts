import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

/**
 * Petit service de notifications (toasts).
 * L'état est un signal : le composant AppComponent se met à jour tout seul.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  success(message: string): void {
    this.push('success', message);
  }

  error(message: string): void {
    this.push('error', message);
  }

  info(message: string): void {
    this.push('info', message);
  }

  dismiss(id: number): void {
    this.toasts.update(toasts => toasts.filter(toast => toast.id !== id));
  }

  private push(type: ToastType, message: string): void {
    const toast: Toast = { id: this.nextId++, type, message };
    this.toasts.update(toasts => [...toasts, toast]);
    setTimeout(() => this.dismiss(toast.id), 5000);
  }
}
