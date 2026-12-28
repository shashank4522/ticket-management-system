import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { getInitials } from '../../core/models/models';

function confirmPasswordValidator(group: AbstractControl): ValidationErrors | null {
  const next = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (!next || !confirm) return null;
  return next === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>My Profile</h1>
        <p class="page-subtitle">Update your account details and security password</p>
      </div>
    </div>

    <div class="profile-grid" *ngIf="authService.currentUser$ | async as user">
      <div class="card">
        <div class="card-header">
          <h3>Account Information</h3>
        </div>
        <div class="card-body">
          <div class="profile-summary">
            <div class="avatar avatar-lg">{{ initials(user.fullName) }}</div>
            <div>
              <div class="summary-name">{{ user.fullName }}</div>
              <div class="summary-email">{{ user.email }}</div>
              <span class="badge" [ngClass]="'badge-role-' + user.role.toLowerCase()">
                {{ user.role }}
              </span>
            </div>
          </div>

          <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" formControlName="fullName" class="form-control" />
            </div>

            <div class="form-group">
              <label class="form-label">Email Address</label>
              <input type="email" [value]="user.email" class="form-control" disabled />
              <span class="form-hint">Contact an administrator to change your email address.</span>
            </div>

            <div class="form-group">
              <label class="form-label">Department</label>
              <input type="text" formControlName="department" class="form-control" />
            </div>

            <button type="submit" class="btn btn-primary" [disabled]="savingProfile || profileForm.invalid">
              {{ savingProfile ? 'Saving...' : 'Save Profile' }}
            </button>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Change Password</h3>
        </div>
        <div class="card-body">
          <div *ngIf="passwordError" class="alert alert-error">{{ passwordError }}</div>

          <form [formGroup]="passwordForm" (ngSubmit)="changePassword()">
            <div class="form-group">
              <label class="form-label">Current Password <span class="required">*</span></label>
              <input type="password" formControlName="currentPassword" class="form-control" />
            </div>

            <div class="form-group">
              <label class="form-label">New Password <span class="required">*</span></label>
              <input type="password" formControlName="newPassword" class="form-control" placeholder="Min 6 characters" />
            </div>

            <div class="form-group">
              <label class="form-label">Confirm New Password <span class="required">*</span></label>
              <input type="password" formControlName="confirmPassword" class="form-control" />
              <span *ngIf="passwordForm.hasError('mismatch') && passwordForm.controls.confirmPassword.touched" class="form-error">
                New passwords do not match.
              </span>
            </div>

            <button type="submit" class="btn btn-primary" [disabled]="savingPassword || passwordForm.invalid">
              {{ savingPassword ? 'Updating...' : 'Update Password' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      max-width: 980px;

      @media (max-width: 840px) {
        grid-template-columns: 1fr;
      }
    }

    .profile-summary {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 22px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border-color);
    }

    .avatar-lg {
      width: 56px;
      height: 56px;
      font-size: 18px;
    }

    .summary-name {
      font-size: 16px;
      font-weight: 700;
    }

    .summary-email {
      font-size: 13px;
      color: var(--text-muted);
      margin-bottom: 6px;
    }
  `]
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly authService = inject(AuthService);
  readonly initials = getInitials;

  savingProfile = false;
  savingPassword = false;
  passwordError = '';

  readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    department: ['', [Validators.maxLength(100)]]
  });

  readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      confirmPassword: ['', Validators.required]
    },
    { validators: confirmPasswordValidator }
  );

  ngOnInit(): void {
    const user = this.authService.currentUser;
    if (user) {
      this.profileForm.patchValue({
        fullName: user.fullName,
        department: user.department ?? ''
      });
    }
    this.authService.refreshCurrentUser().subscribe({
      next: fresh => {
        this.profileForm.patchValue({
          fullName: fresh.fullName,
          department: fresh.department ?? ''
        });
      }
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) return;
    this.savingProfile = true;
    const val = this.profileForm.getRawValue();

    this.authService
      .updateProfile({
        fullName: val.fullName,
        department: val.department || null
      })
      .subscribe({
        next: () => {
          this.savingProfile = false;
          this.toast.success('Profile updated.');
        },
        error: (err: HttpErrorResponse) => {
          this.savingProfile = false;
          this.toast.error(err.error?.message || 'Failed to update profile.');
        }
      });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword = true;
    this.passwordError = '';
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();

    this.authService.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.savingPassword = false;
        this.passwordForm.reset();
        this.toast.success('Password changed successfully.');
      },
      error: (err: HttpErrorResponse) => {
        this.savingPassword = false;
        this.passwordError = err.error?.message || 'Failed to update password.';
      }
    });
  }
}
