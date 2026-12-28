import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container" aria-live="polite">
      <div
        *ngFor="let toast of toastService.toasts$ | async"
        class="toast"
        [ngClass]="'toast-' + toast.type"
        role="status"
      >
        <span class="toast-dot"></span>
        <span class="toast-text">{{ toast.text }}</span>
        <button type="button" class="toast-close" (click)="toastService.dismiss(toast.id)" aria-label="Close">
          &times;
        </button>
      </div>
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 2000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 360px;
      width: calc(100vw - 40px);
    }

    .toast {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 10px;
      background: #0f172a;
      color: #f8fafc;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
      font-size: 13px;
      animation: slideIn 0.2s ease-out;
    }

    .toast-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .toast-success .toast-dot { background: #10b981; }
    .toast-error .toast-dot { background: #ef4444; }
    .toast-info .toast-dot { background: #3b82f6; }

    .toast-text {
      flex: 1;
      line-height: 1.4;
    }

    .toast-close {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      padding: 0 2px;
    }

    .toast-close:hover {
      color: #ffffff;
    }

    @keyframes slideIn {
      from { transform: translateX(20px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `]
})
export class ToastComponent {
  readonly toastService = inject(ToastService);
}
