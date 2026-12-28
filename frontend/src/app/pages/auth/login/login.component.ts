import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card">
        <div class="auth-brand">
          <div class="brand-logo">TD</div>
          <div>
            <h1>Welcome to TicketDesk</h1>
            <p>Sign in to manage and track support tickets</p>
          </div>
        </div>

        <div *ngIf="errorMessage" class="alert alert-error">{{ errorMessage }}</div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-group">
            <label class="form-label" for="email">Email address</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              class="form-control"
              [class.is-invalid]="isInvalid('email')"
              placeholder="name@company.com"
              autocomplete="email"
            />
            <span *ngIf="isInvalid('email')" class="form-error">
              Please enter a valid email address.
            </span>
          </div>

          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              class="form-control"
              [class.is-invalid]="isInvalid('password')"
              placeholder="Enter your password"
              autocomplete="current-password"
            />
            <span *ngIf="isInvalid('password')" class="form-error">
              Password is required.
            </span>
          </div>

          <button type="submit" class="btn btn-primary btn-block" [disabled]="submitting">
            {{ submitting ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <div class="demo-box">
          <div class="demo-title">Quick-fill demo accounts</div>
          <div class="demo-actions">
            <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('admin@ticketdesk.io', 'Admin@123')">Admin</button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('agent@ticketdesk.io', 'Agent@123')">Agent</button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('user@ticketdesk.io', 'User@123')">User</button>
          </div>
        </div>

        <p class="auth-footer">
          New to TicketDesk? <a routerLink="/register">Create an account</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #312e81 100%);
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      padding: 32px;
      border-radius: 14px;
      box-shadow: 0 24px 50px rgba(0, 0, 0, 0.35);
    }

    .auth-brand {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 24px;

      h1 {
        font-size: 20px;
        font-weight: 700;
        color: var(--text-primary);
      }

      p {
        font-size: 13px;
        color: var(--text-muted);
      }
    }

    .brand-logo {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, #6366f1, #4f46e5);
      color: #fff;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
    }

    .demo-box {
      margin-top: 22px;
      padding: 14px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-color);
      border-radius: 8px;
    }

    .demo-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 10px;
      text-align: center;
    }

    .demo-actions {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }

    .auth-footer {
      margin-top: 20px;
      text-align: center;
      font-size: 13px;
      color: var(--text-muted);
    }
  `]
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  submitting = false;
  errorMessage = '';

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  isInvalid(controlName: 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  fillDemo(email: string, password: string): void {
    this.form.setValue({ email, password });
    this.errorMessage = '';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    this.authService.login(this.form.getRawValue()).subscribe({
      next: res => {
        this.toast.success(`Welcome back, ${res.user.fullName}!`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting = false;
        this.errorMessage = err.error?.message || 'Unable to sign in. Please verify your credentials and API connection.';
      }
    });
  }
}
