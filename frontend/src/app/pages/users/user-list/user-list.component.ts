import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';
import { USER_ROLES, UserDto, UserRole, getInitials } from '../../../core/models/models';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>User Management</h1>
        <p class="page-subtitle">Manage user accounts, support agent roles, and access status</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Add User</button>
    </div>

    <div class="card filter-card">
      <div class="filter-row">
        <input
          type="text"
          class="form-control"
          placeholder="Search by name, email, or department..."
          [(ngModel)]="search"
          (keyup.enter)="loadUsers()"
        />
        <select class="form-control" [(ngModel)]="roleFilter" (change)="loadUsers()">
          <option value="">All Roles</option>
          <option *ngFor="let r of roles" [value]="r">{{ r }}</option>
        </select>
        <button type="button" class="btn btn-secondary" (click)="loadUsers()">Search</button>
      </div>
    </div>

    <div class="card">
      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Loading users...</p>
      </div>

      <div *ngIf="!loading" class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Department</th>
              <th>Role</th>
              <th>Status</th>
              <th>Created</th>
              <th>Assigned</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let user of users">
              <td>
                <div class="user-cell">
                  <span class="avatar avatar-sm">{{ initials(user.fullName) }}</span>
                  <div>
                    <div class="user-name">{{ user.fullName }}</div>
                    <div class="user-email">{{ user.email }}</div>
                  </div>
                </div>
              </td>
              <td class="text-muted">{{ user.department || '—' }}</td>
              <td>
                <span class="badge" [ngClass]="'badge-role-' + user.role.toLowerCase()">
                  {{ user.role }}
                </span>
              </td>
              <td>
                <span class="badge" [ngClass]="user.isActive ? 'badge-active' : 'badge-inactive'">
                  {{ user.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>{{ user.createdTicketCount }}</td>
              <td>{{ user.assignedTicketCount }}</td>
              <td class="text-muted">{{ user.createdAt | date:'mediumDate' }}</td>
              <td>
                <button type="button" class="btn btn-secondary btn-sm" (click)="openEditModal(user)">
                  Edit
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    <div class="modal-backdrop" *ngIf="modalOpen" (click)="closeModal()">
      <div class="modal-dialog" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editingUser ? 'Edit User' : 'Create User' }}</h3>
          <button type="button" class="btn btn-ghost btn-sm" (click)="closeModal()">&times;</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="saveUser()">
          <div class="modal-body">
            <div *ngIf="modalError" class="alert alert-error">{{ modalError }}</div>

            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" formControlName="fullName" class="form-control" />
            </div>

            <div class="form-group" *ngIf="!editingUser">
              <label class="form-label">Email <span class="required">*</span></label>
              <input type="email" formControlName="email" class="form-control" />
            </div>

            <div class="form-group" *ngIf="!editingUser">
              <label class="form-label">Temporary Password <span class="required">*</span></label>
              <input type="password" formControlName="password" class="form-control" placeholder="Min 6 characters" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Role <span class="required">*</span></label>
                <select formControlName="role" class="form-control">
                  <option *ngFor="let r of roles" [value]="r">{{ r }}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Department</label>
                <input type="text" formControlName="department" class="form-control" />
              </div>
            </div>

            <div class="form-group" *ngIf="editingUser">
              <label class="checkbox-label">
                <input type="checkbox" formControlName="isActive" />
                <span>Account is active (can sign in)</span>
              </label>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="saving">
              {{ saving ? 'Saving...' : (editingUser ? 'Save Changes' : 'Create User') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .filter-card {
      padding: 16px;
      margin-bottom: 18px;
    }

    .filter-row {
      display: grid;
      grid-template-columns: 1fr 200px auto;
      gap: 10px;

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .user-name {
      font-weight: 600;
      color: var(--text-primary);
    }

    .user-email {
      font-size: 12px;
      color: var(--text-muted);
    }

    .checkbox-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13.5px;
      cursor: pointer;
    }
  `]
})
export class UserListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly roles = USER_ROLES;
  readonly initials = getInitials;

  users: UserDto[] = [];
  loading = true;
  search = '';
  roleFilter: UserRole | '' = '';

  modalOpen = false;
  editingUser: UserDto | null = null;
  saving = false;
  modalError = '';

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(6)]],
    role: ['User' as UserRole, Validators.required],
    department: [''],
    isActive: [true]
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.userService.getUsers(this.search.trim() || undefined, this.roleFilter).subscribe({
      next: users => {
        this.users = users;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load users.');
      }
    });
  }

  openCreateModal(): void {
    this.editingUser = null;
    this.modalError = '';
    this.form.controls.email.setValidators([Validators.required, Validators.email]);
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.reset({
      fullName: '',
      email: '',
      password: '',
      role: 'Agent',
      department: '',
      isActive: true
    });
    this.form.controls.email.updateValueAndValidity();
    this.form.controls.password.updateValueAndValidity();
    this.modalOpen = true;
  }

  openEditModal(user: UserDto): void {
    this.editingUser = user;
    this.modalError = '';
    this.form.controls.email.clearValidators();
    this.form.controls.password.clearValidators();
    this.form.reset({
      fullName: user.fullName,
      email: user.email,
      password: '',
      role: user.role,
      department: user.department ?? '',
      isActive: user.isActive
    });
    this.form.controls.email.updateValueAndValidity();
    this.form.controls.password.updateValueAndValidity();
    this.modalOpen = true;
  }

  closeModal(): void {
    this.modalOpen = false;
  }

  saveUser(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.modalError = '';
    const val = this.form.getRawValue();

    if (this.editingUser) {
      this.userService
        .updateUser(this.editingUser.id, {
          fullName: val.fullName,
          role: val.role,
          department: val.department || null,
          isActive: val.isActive
        })
        .subscribe({
          next: () => {
            this.saving = false;
            this.modalOpen = false;
            this.toast.success('User updated successfully.');
            this.loadUsers();
          },
          error: (err: HttpErrorResponse) => {
            this.saving = false;
            this.modalError = err.error?.message || 'Failed to update user.';
          }
        });
    } else {
      this.userService
        .createUser({
          fullName: val.fullName,
          email: val.email,
          password: val.password,
          role: val.role,
          department: val.department || null
        })
        .subscribe({
          next: () => {
            this.saving = false;
            this.modalOpen = false;
            this.toast.success('User created successfully.');
            this.loadUsers();
          },
          error: (err: HttpErrorResponse) => {
            this.saving = false;
            this.modalError = err.error?.message || 'Failed to create user.';
          }
        });
    }
  }
}
