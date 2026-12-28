import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { TicketService } from '../../../core/services/ticket.service';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TicketCategory,
  TicketPriority,
  UserSummaryDto
} from '../../../core/models/models';

@Component({
  selector: 'app-ticket-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>Create New Ticket</h1>
        <p class="page-subtitle">Describe the issue clearly so our support team can resolve it quickly</p>
      </div>
      <a routerLink="/tickets" class="btn btn-secondary">Back to Tickets</a>
    </div>

    <div class="card form-card">
      <div class="card-body">
        <div *ngIf="errorMessage" class="alert alert-error">{{ errorMessage }}</div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-group">
            <label class="form-label" for="title">Title <span class="required">*</span></label>
            <input
              id="title"
              type="text"
              formControlName="title"
              class="form-control"
              [class.is-invalid]="isInvalid('title')"
              placeholder="Brief summary of the issue (e.g., Unable to export Q4 invoice PDF)"
            />
            <span *ngIf="isInvalid('title')" class="form-error">
              Title is required (5–200 characters).
            </span>
          </div>

          <div class="form-group">
            <label class="form-label" for="description">Description <span class="required">*</span></label>
            <textarea
              id="description"
              formControlName="description"
              rows="6"
              class="form-control"
              [class.is-invalid]="isInvalid('description')"
              placeholder="Include steps to reproduce, expected behavior, and any relevant IDs or error messages..."
            ></textarea>
            <span *ngIf="isInvalid('description')" class="form-error">
              Description must be at least 10 characters.
            </span>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="category">Category <span class="required">*</span></label>
              <select id="category" formControlName="category" class="form-control">
                <option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="priority">Priority <span class="required">*</span></label>
              <select id="priority" formControlName="priority" class="form-control">
                <option *ngFor="let p of priorities" [value]="p.value">{{ p.label }}</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="dueDate">Target Due Date</label>
              <input id="dueDate" type="date" formControlName="dueDate" class="form-control" />
              <span class="form-hint">Optional deadline for resolution</span>
            </div>

            <div class="form-group" *ngIf="authService.isStaff">
              <label class="form-label" for="assignedToId">Assign Agent</label>
              <select id="assignedToId" formControlName="assignedToId" class="form-control">
                <option value="">Unassigned</option>
                <option *ngFor="let agent of agents" [value]="agent.id">
                  {{ agent.fullName }} ({{ agent.role }})
                </option>
              </select>
            </div>
          </div>

          <div class="form-actions">
            <a routerLink="/tickets" class="btn btn-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary" [disabled]="submitting">
              {{ submitting ? 'Submitting...' : 'Submit Ticket' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .form-card {
      max-width: 780px;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
      padding-top: 18px;
      border-top: 1px solid var(--border-color);
    }
  `]
})
export class TicketCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly authService = inject(AuthService);

  readonly categories = TICKET_CATEGORIES;
  readonly priorities = TICKET_PRIORITIES;

  agents: UserSummaryDto[] = [];
  submitting = false;
  errorMessage = '';

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]],
    category: ['Technical' as TicketCategory, [Validators.required]],
    priority: ['Medium' as TicketPriority, [Validators.required]],
    dueDate: [''],
    assignedToId: ['']
  });

  ngOnInit(): void {
    if (this.authService.isStaff) {
      this.userService.getAgents().subscribe({
        next: agents => (this.agents = agents)
      });
    }
  }

  isInvalid(controlName: 'title' | 'description'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    const value = this.form.getRawValue();

    this.ticketService
      .createTicket({
        title: value.title,
        description: value.description,
        category: value.category,
        priority: value.priority,
        dueDate: value.dueDate ? new Date(value.dueDate).toISOString() : null,
        assignedToId: value.assignedToId ? Number(value.assignedToId) : null
      })
      .subscribe({
        next: created => {
          this.toast.success(`Ticket ${created.ticketNumber} created successfully.`);
          this.router.navigate(['/tickets', created.id]);
        },
        error: (err: HttpErrorResponse) => {
          this.submitting = false;
          this.errorMessage = err.error?.message || 'Failed to create ticket. Please check your input.';
        }
      });
  }
}
