import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TicketService } from '../../../core/services/ticket.service';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  PagedResult,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketCategory,
  TicketListItemDto,
  TicketPriority,
  TicketStatus,
  UserSummaryDto,
  formatCategoryLabel
} from '../../../core/models/models';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Tickets</h1>
        <p class="page-subtitle">
          {{ authService.isStaff ? 'Search, filter, assign, and resolve support tickets' : 'Track the progress of your support requests' }}
        </p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" (click)="exportCsv()" [disabled]="exporting || loading">
          {{ exporting ? 'Exporting...' : 'Export CSV' }}
        </button>
        <a routerLink="/tickets/new" class="btn btn-primary">+ Create Ticket</a>
      </div>
    </div>

    <!-- Filters -->
    <div class="card filter-card">
      <div class="filter-grid">
        <input
          type="text"
          class="form-control"
          placeholder="Search ticket # or title..."
          [(ngModel)]="search"
          (keyup.enter)="applyFilters()"
        />

        <select class="form-control" [(ngModel)]="status" (change)="applyFilters()">
          <option value="">All Statuses</option>
          <option *ngFor="let s of statuses" [value]="s.value">{{ s.label }}</option>
        </select>

        <select class="form-control" [(ngModel)]="priority" (change)="applyFilters()">
          <option value="">All Priorities</option>
          <option *ngFor="let p of priorities" [value]="p.value">{{ p.label }}</option>
        </select>

        <select class="form-control" [(ngModel)]="category" (change)="applyFilters()">
          <option value="">All Categories</option>
          <option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</option>
        </select>

        <select *ngIf="authService.isStaff" class="form-control" [(ngModel)]="assigneeFilter" (change)="applyFilters()">
          <option value="">All Assignees</option>
          <option value="mine">Assigned to Me</option>
          <option value="unassigned">Unassigned Only</option>
          <option *ngFor="let agent of agents" [value]="agent.id">{{ agent.fullName }}</option>
        </select>

        <div class="filter-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="applyFilters()">Filter</button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="resetFilters()">Reset</button>
        </div>
      </div>
    </div>

    <!-- Ticket Table Card -->
    <div class="card">
      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Loading tickets...</p>
      </div>

      <div *ngIf="!loading && errorMessage" class="card-body">
        <div class="alert alert-error">{{ errorMessage }}</div>
      </div>

      <ng-container *ngIf="!loading && !errorMessage && result">
        <div *ngIf="result.items.length === 0" class="empty-state">
          <h3>No matching tickets</h3>
          <p>Try adjusting your search or filter criteria, or submit a new ticket.</p>
          <a routerLink="/tickets/new" class="btn btn-primary">Create Ticket</a>
        </div>

        <div *ngIf="result.items.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" (click)="toggleSort('ticketNumber')">
                  Ticket {{ sortIndicator('ticketNumber') }}
                </th>
                <th class="sortable" (click)="toggleSort('title')">
                  Title {{ sortIndicator('title') }}
                </th>
                <th class="sortable" (click)="toggleSort('status')">
                  Status {{ sortIndicator('status') }}
                </th>
                <th class="sortable" (click)="toggleSort('priority')">
                  Priority {{ sortIndicator('priority') }}
                </th>
                <th>Category</th>
                <th>Requester</th>
                <th>Assignee</th>
                <th class="sortable" (click)="toggleSort('updatedAt')">
                  Updated {{ sortIndicator('updatedAt') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let ticket of result.items">
                <td class="font-mono ticket-num-cell">
                  <a [routerLink]="['/tickets', ticket.id]">{{ ticket.ticketNumber }}</a>
                </td>
                <td class="title-cell">
                  <a [routerLink]="['/tickets', ticket.id]" class="ticket-title-link">{{ ticket.title }}</a>
                  <span *ngIf="ticket.commentCount > 0" class="comment-chip">{{ ticket.commentCount }} msg</span>
                </td>
                <td><app-status-badge [status]="ticket.status"></app-status-badge></td>
                <td><app-status-badge [priority]="ticket.priority"></app-status-badge></td>
                <td class="text-muted">{{ formatCat(ticket.category) }}</td>
                <td>{{ ticket.createdBy.fullName }}</td>
                <td>
                  <span *ngIf="ticket.assignedTo; else unassigned">{{ ticket.assignedTo.fullName }}</span>
                  <ng-template #unassigned><span class="text-muted">Unassigned</span></ng-template>
                </td>
                <td class="text-muted nowrap">{{ ticket.updatedAt | date:'MMM d, y' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div *ngIf="result.totalCount > 0" class="pagination-bar">
          <span class="page-info">
            Showing {{ startItem }}–{{ endItem }} of {{ result.totalCount }} tickets
          </span>
          <div class="page-controls">
            <button type="button" class="btn btn-secondary btn-sm" [disabled]="page <= 1" (click)="goToPage(page - 1)">
              Previous
            </button>
            <span class="page-indicator">Page {{ result.page }} of {{ result.totalPages }}</span>
            <button type="button" class="btn btn-secondary btn-sm" [disabled]="page >= result.totalPages" (click)="goToPage(page + 1)">
              Next
            </button>
          </div>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .header-actions {
      display: flex;
      gap: 10px;
    }

    .filter-card {
      padding: 16px;
      margin-bottom: 18px;
    }

    .filter-grid {
      display: grid;
      grid-template-columns: 1.8fr repeat(4, minmax(130px, 1fr)) auto;
      gap: 10px;
      align-items: center;

      @media (max-width: 1180px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .filter-actions {
      display: flex;
      gap: 8px;
    }

    .sortable {
      cursor: pointer;
      user-select: none;

      &:hover {
        color: var(--primary);
      }
    }

    .ticket-num-cell a {
      font-weight: 600;
      font-size: 12.5px;
      color: var(--primary);
    }

    .title-cell {
      max-width: 340px;
    }

    .ticket-title-link {
      font-weight: 500;
      color: var(--text-primary);

      &:hover {
        color: var(--primary);
      }
    }

    .comment-chip {
      display: inline-block;
      margin-left: 8px;
      padding: 1px 7px;
      font-size: 11px;
      font-weight: 500;
      border-radius: 9999px;
      background: #f1f5f9;
      color: var(--text-muted);
    }

    .nowrap {
      white-space: nowrap;
    }

    .pagination-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 20px;
      border-top: 1px solid var(--border-color);
      background: var(--bg-subtle);
      font-size: 13px;
      color: var(--text-muted);
    }

    .page-controls {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .page-indicator {
      color: var(--text-primary);
      font-weight: 500;
    }
  `]
})
export class TicketListComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly userService = inject(UserService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  readonly authService = inject(AuthService);

  readonly statuses = TICKET_STATUSES;
  readonly priorities = TICKET_PRIORITIES;
  readonly categories = TICKET_CATEGORIES;
  readonly formatCat = formatCategoryLabel;

  agents: UserSummaryDto[] = [];
  result: PagedResult<TicketListItemDto> | null = null;
  loading = true;
  exporting = false;
  errorMessage = '';

  search = '';
  status: TicketStatus | '' = '';
  priority: TicketPriority | '' = '';
  category: TicketCategory | '' = '';
  assigneeFilter = '';
  sortBy = 'updatedAt';
  sortDirection: 'asc' | 'desc' = 'desc';
  page = 1;
  pageSize = 10;

  get startItem(): number {
    if (!this.result || this.result.totalCount === 0) return 0;
    return (this.result.page - 1) * this.result.pageSize + 1;
  }

  get endItem(): number {
    if (!this.result) return 0;
    return Math.min(this.result.page * this.result.pageSize, this.result.totalCount);
  }

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('mineOnly') === 'true') {
      this.assigneeFilter = 'mine';
    }
    if (this.authService.isStaff) {
      this.userService.getAgents().subscribe({
        next: agents => (this.agents = agents)
      });
    }
    this.loadTickets();
  }

  loadTickets(): void {
    this.loading = true;
    this.errorMessage = '';

    const assignedToId =
      this.assigneeFilter && this.assigneeFilter !== 'mine' && this.assigneeFilter !== 'unassigned'
        ? Number(this.assigneeFilter)
        : '';

    this.ticketService
      .getTickets({
        search: this.search.trim() || undefined,
        status: this.status,
        priority: this.priority,
        category: this.category,
        assignedToId,
        mineOnly: this.assigneeFilter === 'mine',
        unassignedOnly: this.assigneeFilter === 'unassigned',
        sortBy: this.sortBy,
        sortDirection: this.sortDirection,
        page: this.page,
        pageSize: this.pageSize
      })
      .subscribe({
        next: data => {
          this.result = data;
          this.loading = false;
        },
        error: () => {
          this.errorMessage = 'Failed to load tickets. Please ensure the API is running.';
          this.loading = false;
        }
      });
  }

  applyFilters(): void {
    this.page = 1;
    this.loadTickets();
  }

  resetFilters(): void {
    this.search = '';
    this.status = '';
    this.priority = '';
    this.category = '';
    this.assigneeFilter = '';
    this.sortBy = 'updatedAt';
    this.sortDirection = 'desc';
    this.page = 1;
    this.loadTickets();
  }

  toggleSort(column: string): void {
    if (this.sortBy === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortDirection = 'asc';
    }
    this.loadTickets();
  }

  sortIndicator(column: string): string {
    if (this.sortBy !== column) return '';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  goToPage(nextPage: number): void {
    this.page = nextPage;
    this.loadTickets();
  }

  exportCsv(): void {
    this.exporting = true;
    const assignedToId =
      this.assigneeFilter && this.assigneeFilter !== 'mine' && this.assigneeFilter !== 'unassigned'
        ? Number(this.assigneeFilter)
        : '';

    this.ticketService
      .exportTicketsCsv({
        search: this.search.trim() || undefined,
        status: this.status,
        priority: this.priority,
        category: this.category,
        assignedToId,
        mineOnly: this.assigneeFilter === 'mine',
        unassignedOnly: this.assigneeFilter === 'unassigned'
      })
      .subscribe({
        next: blob => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `tickets-export-${new Date().toISOString().slice(0, 10)}.csv`;
          link.click();
          URL.revokeObjectURL(url);
          this.exporting = false;
          this.toast.success('Tickets exported to CSV.');
        },
        error: () => {
          this.exporting = false;
          this.toast.error('Failed to export tickets.');
        }
      });
  }
}
