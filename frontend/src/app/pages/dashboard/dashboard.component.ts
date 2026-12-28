import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { AuthService } from '../../core/services/auth.service';
import { ChartBucketDto, DashboardSummaryDto, formatCategoryLabel } from '../../core/models/models';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';

interface DonutSegment {
  label: string;
  count: number;
  color: string;
  dashArray: string;
  dashOffset: number;
  percentage: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Dashboard</h1>
        <p class="page-subtitle">
          {{ authService.isStaff ? 'Real-time overview across all support queues' : 'Summary of your submitted support requests' }}
        </p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" (click)="loadSummary()" [disabled]="loading">
          Refresh
        </button>
        <a routerLink="/tickets/new" class="btn btn-primary">+ New Ticket</a>
      </div>
    </div>

    <div *ngIf="loading" class="card loading-state">
      <div class="spinner"></div>
      <p>Loading dashboard metrics...</p>
    </div>

    <div *ngIf="!loading && errorMessage" class="alert alert-error">{{ errorMessage }}</div>

    <ng-container *ngIf="!loading && summary">
      <!-- KPI Grid -->
      <div class="kpi-grid">
        <div class="kpi-card card">
          <div class="kpi-label">Total Tickets</div>
          <div class="kpi-value">{{ summary.totalTickets }}</div>
          <div class="kpi-meta">{{ summary.resolvedTickets + summary.closedTickets }} resolved or closed</div>
        </div>

        <div class="kpi-card card kpi-blue">
          <div class="kpi-label">Open</div>
          <div class="kpi-value">{{ summary.openTickets }}</div>
          <div class="kpi-meta">{{ summary.unassignedTickets }} unassigned</div>
        </div>

        <div class="kpi-card card kpi-amber">
          <div class="kpi-label">In Progress</div>
          <div class="kpi-value">{{ summary.inProgressTickets }}</div>
          <div class="kpi-meta">{{ summary.onHoldTickets }} on hold</div>
        </div>

        <div class="kpi-card card kpi-green">
          <div class="kpi-label">Resolved</div>
          <div class="kpi-value">{{ summary.resolvedTickets }}</div>
          <div class="kpi-meta">Avg {{ summary.averageResolutionHours }}h resolution</div>
        </div>

        <div class="kpi-card card kpi-red">
          <div class="kpi-label">High / Critical</div>
          <div class="kpi-value">{{ summary.criticalAndHighTickets }}</div>
          <div class="kpi-meta">Active priority tickets</div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="charts-grid">
        <!-- Status Donut -->
        <div class="card">
          <div class="card-header">
            <h3>Status Distribution</h3>
          </div>
          <div class="card-body donut-layout">
            <div class="donut-wrap">
              <svg viewBox="0 0 120 120" class="donut-svg">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#f1f5f9" stroke-width="16"></circle>
                <circle
                  *ngFor="let seg of donutSegments"
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  [attr.stroke]="seg.color"
                  stroke-width="16"
                  [attr.stroke-dasharray]="seg.dashArray"
                  [attr.stroke-dashoffset]="seg.dashOffset"
                  transform="rotate(-90 60 60)"
                ></circle>
              </svg>
              <div class="donut-center">
                <span class="donut-total">{{ summary.totalTickets }}</span>
                <span class="donut-sub">Tickets</span>
              </div>
            </div>

            <div class="legend-list">
              <div *ngFor="let seg of donutSegments" class="legend-item">
                <span class="legend-dot" [style.background]="seg.color"></span>
                <span class="legend-label">{{ seg.label }}</span>
                <span class="legend-count">{{ seg.count }} ({{ seg.percentage }}%)</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 7-day trend -->
        <div class="card">
          <div class="card-header">
            <h3>Last 7 Days Activity</h3>
            <div class="trend-legend">
              <span><i class="dot-created"></i>Created</span>
              <span><i class="dot-resolved"></i>Resolved</span>
            </div>
          </div>
          <div class="card-body">
            <div class="trend-chart">
              <div *ngFor="let point of summary.last7DaysTrend" class="trend-col">
                <div class="trend-bars">
                  <div
                    class="bar bar-created"
                    [style.height.%]="barHeight(point.created, maxTrendValue)"
                    [title]="point.date + ': ' + point.created + ' created'"
                  >
                    <span *ngIf="point.created > 0" class="bar-val">{{ point.created }}</span>
                  </div>
                  <div
                    class="bar bar-resolved"
                    [style.height.%]="barHeight(point.resolved, maxTrendValue)"
                    [title]="point.date + ': ' + point.resolved + ' resolved'"
                  >
                    <span *ngIf="point.resolved > 0" class="bar-val">{{ point.resolved }}</span>
                  </div>
                </div>
                <span class="trend-date">{{ point.date }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Priority & Category Row -->
      <div class="charts-grid">
        <div class="card">
          <div class="card-header">
            <h3>Tickets by Priority</h3>
          </div>
          <div class="card-body progress-list">
            <div *ngFor="let item of summary.priorityBreakdown" class="progress-row">
              <div class="progress-head">
                <span>{{ item.label }}</span>
                <span class="progress-count">{{ item.count }}</span>
              </div>
              <div class="progress-track">
                <div
                  class="progress-fill"
                  [style.width.%]="percentOfTotal(item)"
                  [style.background]="item.color"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>Tickets by Category</h3>
          </div>
          <div class="card-body progress-list">
            <div *ngFor="let item of summary.categoryBreakdown" class="progress-row">
              <div class="progress-head">
                <span>{{ item.label }}</span>
                <span class="progress-count">{{ item.count }}</span>
              </div>
              <div class="progress-track">
                <div
                  class="progress-fill"
                  [style.width.%]="percentOfTotal(item)"
                  [style.background]="item.color"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Panels -->
      <div class="bottom-grid" [class.single-col]="!authService.isStaff">
        <div class="card">
          <div class="card-header">
            <h3>Recent Ticket Activity</h3>
            <a routerLink="/tickets" class="link-sm">View all</a>
          </div>
          <div class="table-responsive" *ngIf="summary.recentTickets.length > 0; else noRecent">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let ticket of summary.recentTickets">
                  <td>
                    <a [routerLink]="['/tickets', ticket.id]" class="ticket-link">
                      <span class="ticket-num font-mono">{{ ticket.ticketNumber }}</span>
                      <span class="ticket-title">{{ ticket.title }}</span>
                    </a>
                  </td>
                  <td><app-status-badge [status]="ticket.status"></app-status-badge></td>
                  <td><app-status-badge [priority]="ticket.priority"></app-status-badge></td>
                  <td class="text-muted">{{ ticket.assignedTo?.fullName || 'Unassigned' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #noRecent>
            <div class="empty-state">
              <p>No tickets found yet.</p>
              <a routerLink="/tickets/new" class="btn btn-primary btn-sm">Create your first ticket</a>
            </div>
          </ng-template>
        </div>

        <div class="card" *ngIf="authService.isStaff">
          <div class="card-header">
            <h3>My Assigned Queue</h3>
            <a routerLink="/tickets" [queryParams]="{ mineOnly: 'true' }" class="link-sm">Open queue</a>
          </div>
          <div class="queue-list" *ngIf="summary.myAssignedTickets.length > 0; else emptyQueue">
            <a
              *ngFor="let ticket of summary.myAssignedTickets"
              [routerLink]="['/tickets', ticket.id]"
              class="queue-item"
            >
              <div class="queue-top">
                <span class="ticket-num font-mono">{{ ticket.ticketNumber }}</span>
                <app-status-badge [priority]="ticket.priority"></app-status-badge>
              </div>
              <div class="queue-title">{{ ticket.title }}</div>
              <div class="queue-meta">
                <span>{{ formatCat(ticket.category) }}</span>
                <app-status-badge [status]="ticket.status"></app-status-badge>
              </div>
            </a>
          </div>
          <ng-template #emptyQueue>
            <div class="empty-state">
              <p>No active tickets currently assigned to you.</p>
            </div>
          </ng-template>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .header-actions {
      display: flex;
      gap: 10px;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 20px;

      @media (max-width: 1180px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      @media (max-width: 680px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    .kpi-card {
      padding: 18px 20px;
      border-top: 3px solid var(--primary);
    }

    .kpi-blue { border-top-color: #3b82f6; }
    .kpi-amber { border-top-color: #f59e0b; }
    .kpi-green { border-top-color: #10b981; }
    .kpi-red { border-top-color: #ef4444; }

    .kpi-label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
    }

    .kpi-value {
      font-size: 28px;
      font-weight: 700;
      margin: 6px 0 4px;
      color: var(--text-primary);
    }

    .kpi-meta {
      font-size: 12px;
      color: var(--text-muted);
    }

    .charts-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      margin-bottom: 20px;

      @media (max-width: 960px) {
        grid-template-columns: 1fr;
      }
    }

    .donut-layout {
      display: flex;
      align-items: center;
      gap: 28px;
      flex-wrap: wrap;
      justify-content: center;
    }

    .donut-wrap {
      position: relative;
      width: 164px;
      height: 164px;
      flex-shrink: 0;
    }

    .donut-svg {
      width: 100%;
      height: 100%;
    }

    .donut-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .donut-total {
      font-size: 26px;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.1;
    }

    .donut-sub {
      font-size: 11.5px;
      color: var(--text-muted);
    }

    .legend-list {
      flex: 1;
      min-width: 180px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }

    .legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 3px;
      flex-shrink: 0;
    }

    .legend-label {
      flex: 1;
      color: var(--text-secondary);
    }

    .legend-count {
      font-weight: 600;
      color: var(--text-primary);
    }

    .trend-legend {
      display: flex;
      gap: 14px;
      font-size: 12px;
      color: var(--text-muted);

      span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      i {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 2px;
      }

      .dot-created { background: #4f46e5; }
      .dot-resolved { background: #10b981; }
    }

    .trend-chart {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 10px;
      height: 184px;
      align-items: end;
      padding-top: 18px;
    }

    .trend-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      gap: 8px;
    }

    .trend-bars {
      flex: 1;
      width: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 4px;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 4px;
    }

    .bar {
      width: 14px;
      min-height: 4px;
      border-radius: 4px 4px 0 0;
      position: relative;
      transition: height 0.3s ease;
    }

    .bar-created { background: #4f46e5; }
    .bar-resolved { background: #10b981; }

    .bar-val {
      position: absolute;
      top: -16px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 10px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .trend-date {
      font-size: 11px;
      color: var(--text-muted);
      white-space: nowrap;
    }

    .progress-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .progress-head {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      margin-bottom: 6px;
    }

    .progress-count {
      font-weight: 600;
      color: var(--text-primary);
    }

    .progress-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 9999px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 9999px;
      transition: width 0.3s ease;
    }

    .bottom-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 20px;

      &.single-col {
        grid-template-columns: 1fr;
      }

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .link-sm {
      font-size: 13px;
      font-weight: 500;
    }

    .ticket-link {
      display: flex;
      flex-direction: column;
      gap: 2px;
      text-decoration: none;

      &:hover .ticket-title {
        color: var(--primary);
        text-decoration: underline;
      }
    }

    .ticket-num {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .ticket-title {
      font-size: 13.5px;
      font-weight: 500;
      color: var(--text-primary);
    }

    .queue-list {
      display: flex;
      flex-direction: column;
    }

    .queue-item {
      padding: 14px 20px;
      border-bottom: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      gap: 6px;
      text-decoration: none;
      transition: background-color 0.15s ease;

      &:last-child { border-bottom: none; }
      &:hover { background: var(--bg-subtle); text-decoration: none; }
    }

    .queue-top,
    .queue-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      color: var(--text-muted);
    }

    .queue-title {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--text-primary);
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  readonly authService = inject(AuthService);
  readonly formatCat = formatCategoryLabel;

  summary: DashboardSummaryDto | null = null;
  donutSegments: DonutSegment[] = [];
  maxTrendValue = 1;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading = true;
    this.errorMessage = '';
    this.dashboardService.getSummary().subscribe({
      next: data => {
        this.summary = data;
        this.buildDonutSegments(data);
        this.maxTrendValue = Math.max(
          1,
          ...data.last7DaysTrend.map(p => Math.max(p.created, p.resolved))
        );
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load dashboard metrics. Confirm the ASP.NET Core API is running on port 5000.';
        this.loading = false;
      }
    });
  }

  barHeight(value: number, max: number): number {
    if (value <= 0 || max <= 0) return 0;
    return Math.max(10, Math.round((value / max) * 100));
  }

  percentOfTotal(item: ChartBucketDto): number {
    if (!this.summary || this.summary.totalTickets === 0) return 0;
    return Math.round((item.count / this.summary.totalTickets) * 100);
  }

  private buildDonutSegments(data: DashboardSummaryDto): void {
    const circumference = 2 * Math.PI * 46;
    const total = data.totalTickets;
    let cumulative = 0;

    this.donutSegments = data.statusBreakdown.map(bucket => {
      const fraction = total > 0 ? bucket.count / total : 0;
      const length = fraction * circumference;
      const segment: DonutSegment = {
        label: bucket.label,
        count: bucket.count,
        color: bucket.color,
        dashArray: `${length} ${circumference}`,
        dashOffset: -cumulative,
        percentage: total > 0 ? Math.round(fraction * 100) : 0
      };
      cumulative += length;
      return segment;
    });
  }
}
