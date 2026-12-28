import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { TicketService } from '../../../core/services/ticket.service';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketCategory,
  TicketDetailDto,
  TicketPriority,
  TicketStatus,
  UserSummaryDto,
  formatCategoryLabel,
  getInitials
} from '../../../core/models/models';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, StatusBadgeComponent],
  template: `
    <div *ngIf="loading" class="card loading-state">
      <div class="spinner"></div>
      <p>Loading ticket details...</p>
    </div>

    <div *ngIf="!loading && errorMessage" class="alert alert-error">
      {{ errorMessage }}
      <a routerLink="/tickets" class="back-inline">Back to Tickets</a>
    </div>

    <ng-container *ngIf="!loading && ticket">
      <div class="page-header">
        <div>
          <div class="breadcrumb">
            <a routerLink="/tickets">Tickets</a>
            <span>/</span>
            <span class="font-mono">{{ ticket.ticketNumber }}</span>
          </div>
          <h1 class="detail-title">{{ ticket.title }}</h1>
          <div class="badge-row">
            <app-status-badge [status]="ticket.status"></app-status-badge>
            <app-status-badge [priority]="ticket.priority"></app-status-badge>
            <span class="meta-chip">{{ formatCat(ticket.category) }}</span>
          </div>
        </div>
        <div class="header-actions">
          <button *ngIf="canEdit" type="button" class="btn btn-secondary" (click)="toggleEdit()">
            {{ editing ? 'Cancel Edit' : 'Edit Ticket' }}
          </button>
          <button *ngIf="canDelete" type="button" class="btn btn-danger" (click)="deleteTicket()">
            Delete
          </button>
        </div>
      </div>

      <div class="detail-grid">
        <!-- Main Column -->
        <div class="main-col">
          <!-- Ticket Description / Edit Form -->
          <div class="card">
            <div class="card-header">
              <h3>{{ editing ? 'Edit Ticket Details' : 'Description' }}</h3>
              <span class="text-muted meta-sm">Created {{ ticket.createdAt | date:'medium' }}</span>
            </div>
            <div class="card-body">
              <ng-container *ngIf="!editing">
                <p class="description-text">{{ ticket.description }}</p>

                <div *ngIf="ticket.resolutionNotes" class="resolution-box">
                  <div class="resolution-label">Resolution Notes</div>
                  <p>{{ ticket.resolutionNotes }}</p>
                </div>
              </ng-container>

              <form *ngIf="editing" [formGroup]="editForm" (ngSubmit)="saveEdit()" novalidate>
                <div class="form-group">
                  <label class="form-label">Title <span class="required">*</span></label>
                  <input type="text" formControlName="title" class="form-control" />
                </div>
                <div class="form-group">
                  <label class="form-label">Description <span class="required">*</span></label>
                  <textarea formControlName="description" rows="5" class="form-control"></textarea>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">Priority</label>
                    <select formControlName="priority" class="form-control">
                      <option *ngFor="let p of priorities" [value]="p.value">{{ p.label }}</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Category</label>
                    <select formControlName="category" class="form-control">
                      <option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</option>
                    </select>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Due Date</label>
                  <input type="date" formControlName="dueDate" class="form-control" />
                </div>
                <div class="form-actions">
                  <button type="button" class="btn btn-secondary" (click)="editing = false">Cancel</button>
                  <button type="submit" class="btn btn-primary" [disabled]="savingEdit || editForm.invalid">
                    {{ savingEdit ? 'Saving...' : 'Save Changes' }}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- Comments Card -->
          <div class="card">
            <div class="card-header">
              <h3>Conversation ({{ ticket.comments.length }})</h3>
            </div>
            <div class="card-body">
              <div *ngIf="ticket.comments.length === 0" class="no-comments">
                No comments yet. Start the conversation below.
              </div>

              <div class="comments-list">
                <div
                  *ngFor="let comment of ticket.comments"
                  class="comment-item"
                  [class.comment-internal]="comment.isInternal"
                >
                  <div class="avatar avatar-sm">{{ initials(comment.author.fullName) }}</div>
                  <div class="comment-body">
                    <div class="comment-head">
                      <span class="comment-author">{{ comment.author.fullName }}</span>
                      <span class="badge" [ngClass]="'badge-role-' + comment.author.role.toLowerCase()">
                        {{ comment.author.role }}
                      </span>
                      <span *ngIf="comment.isInternal" class="internal-tag">Internal Note</span>
                      <span class="comment-time">{{ comment.createdAt | date:'short' }}</span>
                    </div>
                    <p class="comment-text">{{ comment.content }}</p>
                  </div>
                </div>
              </div>

              <form [formGroup]="commentForm" (ngSubmit)="submitComment()" class="comment-form">
                <textarea
                  formControlName="content"
                  rows="3"
                  class="form-control"
                  placeholder="Write a reply or update..."
                ></textarea>
                <div class="comment-form-footer">
                  <label *ngIf="authService.isStaff" class="checkbox-label">
                    <input type="checkbox" formControlName="isInternal" />
                    <span>Internal note (hidden from requester)</span>
                  </label>
                  <button
                    type="submit"
                    class="btn btn-primary btn-sm"
                    [disabled]="submittingComment || commentForm.invalid"
                  >
                    {{ submittingComment ? 'Posting...' : 'Post Reply' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- Side Column -->
        <div class="side-col">
          <!-- Staff Workflow Management -->
          <div class="card" *ngIf="authService.isStaff">
            <div class="card-header">
              <h3>Manage Ticket</h3>
            </div>
            <div class="card-body">
              <form [formGroup]="workflowForm" (ngSubmit)="saveWorkflow()">
                <div class="form-group">
                  <label class="form-label">Status</label>
                  <select formControlName="status" class="form-control">
                    <option *ngFor="let s of statuses" [value]="s.value">{{ s.label }}</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Assigned Agent</label>
                  <select formControlName="assignedToId" class="form-control">
                    <option value="">Unassigned</option>
                    <option *ngFor="let agent of agents" [value]="agent.id">
                      {{ agent.fullName }}
                    </option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Resolution Notes</label>
                  <textarea
                    formControlName="resolutionNotes"
                    rows="3"
                    class="form-control"
                    placeholder="Document the fix or resolution summary..."
                  ></textarea>
                </div>

                <button type="submit" class="btn btn-primary btn-block" [disabled]="savingWorkflow">
                  {{ savingWorkflow ? 'Updating...' : 'Update Status & Assignee' }}
                </button>
              </form>
            </div>
          </div>

          <!-- Metadata -->
          <div class="card">
            <div class="card-header">
              <h3>Details</h3>
            </div>
            <div class="card-body meta-list">
              <div class="meta-item">
                <span class="meta-key">Requester</span>
                <span class="meta-val">{{ ticket.createdBy.fullName }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-key">Assignee</span>
                <span class="meta-val">{{ ticket.assignedTo?.fullName || 'Unassigned' }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-key">Category</span>
                <span class="meta-val">{{ formatCat(ticket.category) }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-key">Due Date</span>
                <span class="meta-val">{{ ticket.dueDate ? (ticket.dueDate | date:'mediumDate') : 'Not set' }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-key">Last Updated</span>
                <span class="meta-val">{{ ticket.updatedAt | date:'short' }}</span>
              </div>
              <div class="meta-item" *ngIf="ticket.resolvedAt">
                <span class="meta-key">Resolved At</span>
                <span class="meta-val">{{ ticket.resolvedAt | date:'short' }}</span>
              </div>
            </div>
          </div>

          <!-- Audit Trail -->
          <div class="card">
            <div class="card-header">
              <h3>Activity History</h3>
            </div>
            <div class="card-body">
              <div *ngIf="ticket.history.length === 0" class="text-muted meta-sm">
                No audit events recorded yet.
              </div>
              <ul class="history-list" *ngIf="ticket.history.length > 0">
                <li *ngFor="let item of ticket.history" class="history-item">
                  <div class="history-dot"></div>
                  <div class="history-content">
                    <div class="history-text">
                      <strong>{{ item.changedBy.fullName }}</strong>
                      changed <em>{{ item.fieldName }}</em>
                      <ng-container *ngIf="item.oldValue"> from "{{ item.oldValue }}"</ng-container>
                      <ng-container *ngIf="item.newValue"> to "{{ item.newValue }}"</ng-container>
                    </div>
                    <div class="history-time">{{ item.changedAt | date:'short' }}</div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .breadcrumb {
      display: flex;
      gap: 6px;
      font-size: 12.5px;
      color: var(--text-muted);
      margin-bottom: 6px;
    }

    .detail-title {
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 8px;
    }

    .badge-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .meta-chip {
      padding: 3px 10px;
      border-radius: 9999px;
      background: #f1f5f9;
      color: var(--text-secondary);
      font-size: 11.5px;
      font-weight: 600;
    }

    .header-actions {
      display: flex;
      gap: 10px;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: 1.75fr 1fr;
      gap: 20px;

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .main-col,
    .side-col {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }

    .meta-sm {
      font-size: 12px;
    }

    .description-text {
      white-space: pre-wrap;
      color: var(--text-secondary);
      line-height: 1.65;
    }

    .resolution-box {
      margin-top: 18px;
      padding: 14px 16px;
      background: var(--success-soft);
      border: 1px solid #a7f3d0;
      border-radius: 8px;
      color: var(--success-text);

      .resolution-label {
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        margin-bottom: 4px;
      }

      p {
        white-space: pre-wrap;
        font-size: 13.5px;
      }
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .no-comments {
      font-size: 13px;
      color: var(--text-muted);
      margin-bottom: 16px;
    }

    .comments-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-bottom: 20px;
    }

    .comment-item {
      display: flex;
      gap: 12px;
      padding: 14px;
      border-radius: 10px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-color);
    }

    .comment-internal {
      background: #fffbeb;
      border-color: #fde68a;
    }

    .comment-body {
      flex: 1;
      min-width: 0;
    }

    .comment-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }

    .comment-author {
      font-weight: 600;
      font-size: 13px;
    }

    .internal-tag {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 9999px;
      background: #fef3c7;
      color: #92400e;
    }

    .comment-time {
      margin-left: auto;
      font-size: 11.5px;
      color: var(--text-muted);
    }

    .comment-text {
      white-space: pre-wrap;
      font-size: 13.5px;
      color: var(--text-secondary);
    }

    .comment-form {
      border-top: 1px solid var(--border-color);
      padding-top: 16px;
    }

    .comment-form-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-top: 10px;
    }

    .checkbox-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12.5px;
      color: var(--text-secondary);
      cursor: pointer;
    }

    .meta-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .meta-item {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border-color);

      &:last-child {
        padding-bottom: 0;
        border-bottom: none;
      }
    }

    .meta-key {
      color: var(--text-muted);
    }

    .meta-val {
      font-weight: 500;
      color: var(--text-primary);
      text-align: right;
    }

    .history-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .history-item {
      display: flex;
      gap: 10px;
      font-size: 12.5px;
    }

    .history-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--primary);
      margin-top: 5px;
      flex-shrink: 0;
    }

    .history-text {
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .history-time {
      font-size: 11px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .back-inline {
      margin-left: 10px;
      font-weight: 600;
    }
  `]
})
export class TicketDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  readonly authService = inject(AuthService);

  readonly statuses = TICKET_STATUSES;
  readonly priorities = TICKET_PRIORITIES;
  readonly categories = TICKET_CATEGORIES;
  readonly formatCat = formatCategoryLabel;
  readonly initials = getInitials;

  ticket: TicketDetailDto | null = null;
  agents: UserSummaryDto[] = [];
  loading = true;
  errorMessage = '';

  editing = false;
  savingEdit = false;
  savingWorkflow = false;
  submittingComment = false;

  readonly editForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]],
    priority: ['Medium' as TicketPriority, Validators.required],
    category: ['Technical' as TicketCategory, Validators.required],
    dueDate: ['']
  });

  readonly workflowForm = this.fb.nonNullable.group({
    status: ['Open' as TicketStatus, Validators.required],
    assignedToId: [''],
    resolutionNotes: ['']
  });

  readonly commentForm = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(2000)]],
    isInternal: [false]
  });

  get canEdit(): boolean {
    if (!this.ticket) return false;
    if (this.authService.isStaff) return true;
    return this.ticket.createdBy.id === this.authService.currentUser?.id && this.ticket.status === 'Open';
  }

  get canDelete(): boolean {
    if (!this.ticket) return false;
    if (this.authService.isAdmin) return true;
    return this.ticket.createdBy.id === this.authService.currentUser?.id && this.ticket.status === 'Open';
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.errorMessage = 'Invalid ticket ID.';
      this.loading = false;
      return;
    }

    if (this.authService.isStaff) {
      this.userService.getAgents().subscribe({
        next: agents => (this.agents = agents)
      });
    }

    this.loadTicket(id);
  }

  loadTicket(id: number): void {
    this.loading = true;
    this.ticketService.getTicketById(id).subscribe({
      next: data => {
        this.applyTicket(data);
        this.loading = false;
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage = err.error?.message || 'Unable to load ticket.';
        this.loading = false;
      }
    });
  }

  toggleEdit(): void {
    this.editing = !this.editing;
    if (this.editing && this.ticket) {
      this.editForm.patchValue({
        title: this.ticket.title,
        description: this.ticket.description,
        priority: this.ticket.priority,
        category: this.ticket.category,
        dueDate: this.ticket.dueDate ? this.ticket.dueDate.substring(0, 10) : ''
      });
    }
  }

  saveEdit(): void {
    if (!this.ticket || this.editForm.invalid) return;
    this.savingEdit = true;
    const val = this.editForm.getRawValue();

    this.ticketService
      .updateTicket(this.ticket.id, {
        title: val.title,
        description: val.description,
        priority: val.priority,
        category: val.category,
        dueDate: val.dueDate ? new Date(val.dueDate).toISOString() : null
      })
      .subscribe({
        next: updated => {
          this.applyTicket(updated);
          this.editing = false;
          this.savingEdit = false;
          this.toast.success('Ticket details updated.');
        },
        error: (err: HttpErrorResponse) => {
          this.savingEdit = false;
          this.toast.error(err.error?.message || 'Failed to update ticket.');
        }
      });
  }

  saveWorkflow(): void {
    if (!this.ticket) return;
    this.savingWorkflow = true;
    const val = this.workflowForm.getRawValue();
    const assigneeId = val.assignedToId ? Number(val.assignedToId) : null;

    this.ticketService
      .updateTicket(this.ticket.id, {
        title: this.ticket.title,
        description: this.ticket.description,
        status: val.status,
        priority: this.ticket.priority,
        category: this.ticket.category,
        dueDate: this.ticket.dueDate ?? null,
        assignedToId: assigneeId,
        updateAssignee: true,
        resolutionNotes: val.resolutionNotes || null
      })
      .subscribe({
        next: updated => {
          this.applyTicket(updated);
          this.savingWorkflow = false;
          this.toast.success('Ticket status and assignment saved.');
        },
        error: (err: HttpErrorResponse) => {
          this.savingWorkflow = false;
          this.toast.error(err.error?.message || 'Failed to update ticket.');
        }
      });
  }

  submitComment(): void {
    if (!this.ticket || this.commentForm.invalid) return;
    this.submittingComment = true;
    const val = this.commentForm.getRawValue();

    this.ticketService.addComment(this.ticket.id, val.content, val.isInternal).subscribe({
      next: comment => {
        this.ticket!.comments = [...this.ticket!.comments, comment];
        this.commentForm.reset({ content: '', isInternal: false });
        this.submittingComment = false;
        this.toast.success(val.isInternal ? 'Internal note added.' : 'Reply posted.');
      },
      error: (err: HttpErrorResponse) => {
        this.submittingComment = false;
        this.toast.error(err.error?.message || 'Failed to post comment.');
      }
    });
  }

  deleteTicket(): void {
    if (!this.ticket) return;
    if (!confirm(`Delete ticket ${this.ticket.ticketNumber}? This cannot be undone.`)) return;

    this.ticketService.deleteTicket(this.ticket.id).subscribe({
      next: () => {
        this.toast.success('Ticket deleted.');
        this.router.navigate(['/tickets']);
      },
      error: (err: HttpErrorResponse) => {
        this.toast.error(err.error?.message || 'Failed to delete ticket.');
      }
    });
  }

  private applyTicket(data: TicketDetailDto): void {
    this.ticket = data;
    this.workflowForm.patchValue({
      status: data.status,
      assignedToId: data.assignedTo ? String(data.assignedTo.id) : '',
      resolutionNotes: data.resolutionNotes ?? ''
    });
  }
}
