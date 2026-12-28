import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { getInitials } from '../../core/models/models';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-layout" [class.sidebar-open]="mobileMenuOpen">
      <div class="sidebar-overlay" *ngIf="mobileMenuOpen" (click)="mobileMenuOpen = false"></div>

      <aside class="sidebar">
        <div class="brand">
          <div class="brand-logo">TD</div>
          <div>
            <div class="brand-name">TicketDesk</div>
            <div class="brand-tagline">Support Platform</div>
          </div>
        </div>

        <nav class="nav-list">
          <a routerLink="/dashboard" routerLinkActive="active" (click)="mobileMenuOpen = false" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1"></rect>
              <rect x="14" y="3" width="7" height="7" rx="1"></rect>
              <rect x="14" y="14" width="7" height="7" rx="1"></rect>
              <rect x="3" y="14" width="7" height="7" rx="1"></rect>
            </svg>
            <span>Dashboard</span>
          </a>

          <a routerLink="/tickets" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" (click)="mobileMenuOpen = false" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"></path>
              <path d="M13 5v2M13 17v2M13 11v2"></path>
            </svg>
            <span>Tickets</span>
          </a>

          <a routerLink="/tickets/new" routerLinkActive="active" (click)="mobileMenuOpen = false" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 8v8M8 12h8"></path>
            </svg>
            <span>New Ticket</span>
          </a>

          <a *ngIf="authService.isAdmin" routerLink="/users" routerLinkActive="active" (click)="mobileMenuOpen = false" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <span>Users</span>
          </a>

          <a routerLink="/profile" routerLinkActive="active" (click)="mobileMenuOpen = false" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="8" r="4"></circle>
              <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"></path>
            </svg>
            <span>Profile</span>
          </a>
        </nav>

        <div class="sidebar-footer" *ngIf="authService.currentUser$ | async as user">
          <div class="user-card">
            <div class="avatar avatar-md user-avatar">{{ initials(user.fullName) }}</div>
            <div class="user-meta">
              <div class="user-name">{{ user.fullName }}</div>
              <div class="user-role">{{ user.role }}</div>
            </div>
          </div>
          <button type="button" class="logout-btn" (click)="authService.logout()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <button type="button" class="menu-toggle" (click)="mobileMenuOpen = !mobileMenuOpen" aria-label="Toggle navigation">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          <div class="topbar-right" *ngIf="authService.currentUser$ | async as user">
            <span class="badge" [ngClass]="'badge-role-' + user.role.toLowerCase()">
              {{ user.role }}
            </span>
            <a routerLink="/profile" class="topbar-user">
              <span class="avatar avatar-sm">{{ initials(user.fullName) }}</span>
              <span class="topbar-user-name">{{ user.fullName }}</span>
            </a>
          </div>
        </header>

        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      min-height: 100vh;
    }

    .sidebar {
      width: var(--sidebar-width);
      background: var(--bg-sidebar);
      color: var(--text-inverse);
      display: flex;
      flex-direction: column;
      position: fixed;
      inset: 0 auto 0 0;
      z-index: 900;
      transition: transform 0.22s ease;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .brand-logo {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6366f1, #4f46e5);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 14px;
      color: #fff;
      letter-spacing: 0.04em;
    }

    .brand-name {
      font-weight: 700;
      font-size: 15px;
      color: #fff;
    }

    .brand-tagline {
      font-size: 11.5px;
      color: #94a3b8;
    }

    .nav-list {
      flex: 1;
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      color: #cbd5e1;
      font-size: 13.5px;
      font-weight: 500;
      text-decoration: none;
      transition: background-color 0.15s ease, color 0.15s ease;

      &:hover {
        background: var(--bg-sidebar-hover);
        color: #fff;
        text-decoration: none;
      }

      &.active {
        background: var(--bg-sidebar-active);
        color: #ffffff;
      }
    }

    .sidebar-footer {
      padding: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .user-card {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
    }

    .user-avatar {
      background: rgba(99, 102, 241, 0.3);
      color: #e0e7ff;
    }

    .user-meta {
      min-width: 0;
    }

    .user-name {
      font-size: 13px;
      font-weight: 600;
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-role {
      font-size: 11.5px;
      color: #94a3b8;
    }

    .logout-btn {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: transparent;
      color: #cbd5e1;
      font-family: inherit;
      font-size: 13px;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;

      &:hover {
        background: rgba(239, 68, 68, 0.18);
        border-color: rgba(239, 68, 68, 0.4);
        color: #fecaca;
      }
    }

    .main-area {
      flex: 1;
      margin-left: var(--sidebar-width);
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .topbar {
      height: var(--header-height);
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      position: sticky;
      top: 0;
      z-index: 800;
    }

    .menu-toggle {
      display: none;
      background: transparent;
      border: none;
      color: var(--text-primary);
      cursor: pointer;
      padding: 6px;
      border-radius: 6px;
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-left: auto;
    }

    .topbar-user {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--text-primary);
      font-weight: 500;
      text-decoration: none;

      &:hover {
        text-decoration: none;
        color: var(--primary);
      }
    }

    .content {
      flex: 1;
      padding: 24px;
      max-width: 1400px;
      width: 100%;
      margin: 0 auto;
    }

    .sidebar-overlay {
      display: none;
    }

    @media (max-width: 900px) {
      .sidebar {
        transform: translateX(-100%);
      }

      .app-layout.sidebar-open .sidebar {
        transform: translateX(0);
      }

      .app-layout.sidebar-open .sidebar-overlay {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.5);
        z-index: 850;
      }

      .main-area {
        margin-left: 0;
      }

      .menu-toggle {
        display: inline-flex;
      }

      .content {
        padding: 16px;
      }

      .topbar {
        padding: 0 16px;
      }

      .topbar-user-name {
        display: none;
      }
    }
  `]
})
export class ShellComponent {
  readonly authService = inject(AuthService);
  mobileMenuOpen = false;
  readonly initials = getInitials;
}
