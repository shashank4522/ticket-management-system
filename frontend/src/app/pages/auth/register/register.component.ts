import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;
  if (!password || !confirmPassword) return null;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card">
        <div class="auth-brand">
          <div class="brand-logo">TD</div>
          <div>
            <h1>Create your account</h1>
            <p>Submit and track support tickets in seconds</p>
          </div>
        </div>

        <div *ngIf="errorMessage" class="alert alert-error">{{ errorMessage }}</div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-group">
            <label class="form-label" for="fullName">Full name <span class="required">*</span></label>
            <input
              id="fullName"
              type="text"
              formControlName="fullName"
              class="form-control"
              [class.is-invalid]="isInvalid('fullName')"
              placeholder="Alex Rivera"
            />
            <span *ngIf="isInvalid('fullName')" class="form-error">
              Full name is required (min 2 characters).
            </span>
          </div>

          <div class="form-group">
            <label class="form-label" for="email">Work email <span class="required">*</span></label>
            <input
              id="email"
              type="email"
              formControlName="email"
              class="form-control"
              [class.is-invalid]="isInvalid('email')"
              placeholder="alex@company.com"
            />
            <span *ngIf="isInvalid('email')" class="form-error">
              Please enter a valid email address.
            </span>
          </div>

          <div class="form-group">
            <label class="form-label" for="department">Department</label>
            <input
              id="department"
              type="text"
              formControlName="department"
              class="form-control"
              placeholder="Engineering, Finance, Sales..."
            />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="password">Password <span class="required">*</span></label>
              <input
                id="password"
                type="password"
                formControlName="password"
                class="form-control"
                [class.is-invalid]="isInvalid('password')"
                placeholder="Min 6 characters"
              />
              <span *ngIf="isInvalid('password')" class="form-error">
                Minimum 6 characters required.
              </span>
            </div>

            <div class="form-group">
              <label class="form-label" for="confirmPassword">Confirm <span class="required">*</span></label>
              <input
                id="confirmPassword"
                type="password"
                formControlName="confirmPassword"
                class="form-control"
                [class.is-invalid]="isInvalid('confirmPassword') || hasPasswordMismatch"
                placeholder="Repeat password"
              />
              <span *ngIf="hasPasswordMismatch" class="form-error">
                Passwords do not match.
              </span>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block" [disabled]="submitting">
            {{ submitting ? 'Creating account...' : 'Create account' }}
          </button>
        </form>

        <p class="auth-footer">
          Already have an account? <a routerLink="/login">Sign in</a>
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
      max-width: 480px;
      padding: 32px;
      border-radius: 14px;
      box-shadow: 0 24px 50px rgba(0, 0, 0, 0.35);
    }

    .auth-brand {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 24px;

      h1 { font-size: 20px; font-weight: 700; }
      p { font-size: 13px; color: var(--text-muted); }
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

    .auth-footer {
      margin-top: 20px;
      text-align: center;
      font-size: 13px;
      color: var(--text-muted);
    }
  `]
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  submitting = false;
  errorMessage = '';

  readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      department: ['', [Validators.maxLength(100)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordMatchValidator }
  );

  get hasPasswordMismatch(): boolean {
    const confirm = this.form.controls.confirmPassword;
    return this.form.hasError('passwordMismatch') && (confirm.touched || confirm.dirty);
  }

  isInvalid(controlName: 'fullName' | 'email' | 'password' | 'confirmPassword'): boolean {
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
    const { fullName, email, password, department } = this.form.getRawValue();

    this.authService.register({ fullName, email, password, department: department || null }).subscribe({
      next: () => {
        this.toast.success('Account created successfully!');
        this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting = false;
        this.errorMessage = err.error?.message || 'Registration failed. Please try again.';
      }
    });
  }
}
