import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TicketPriority, TicketStatus, formatStatusLabel } from '../../core/models/models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span *ngIf="status" class="pill" [ngClass]="'status-' + status.toLowerCase()">
      <span class="dot"></span>
      {{ label }}
    </span>
    <span *ngIf="priority" class="pill" [ngClass]="'priority-' + priority.toLowerCase()">
      {{ priority }}
    </span>
  `,
  styles: [`
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 9999px;
      font-size: 11.5px;
      font-weight: 600;
      white-space: nowrap;
    }

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .status-open { background: #eff6ff; color: #1d4ed8; }
    .status-inprogress { background: #fffbeb; color: #b45309; }
    .status-onhold { background: #f5f3ff; color: #6d28d9; }
    .status-resolved { background: #ecfdf5; color: #047857; }
    .status-closed { background: #f1f5f9; color: #475569; }

    .priority-low { background: #f1f5f9; color: #475569; }
    .priority-medium { background: #eff6ff; color: #1d4ed8; }
    .priority-high { background: #fff7ed; color: #c2410c; }
    .priority-critical { background: #fef2f2; color: #b91c1c; }
  `]
})
export class StatusBadgeComponent {
  @Input() status?: TicketStatus;
  @Input() priority?: TicketPriority;

  get label(): string {
    return this.status ? formatStatusLabel(this.status) : '';
  }
}
