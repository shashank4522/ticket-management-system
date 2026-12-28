export type UserRole = 'User' | 'Agent' | 'Admin';
export type TicketStatus = 'Open' | 'InProgress' | 'OnHold' | 'Resolved' | 'Closed';
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TicketCategory =
  | 'Technical'
  | 'Billing'
  | 'Account'
  | 'FeatureRequest'
  | 'BugReport'
  | 'General';

export const TICKET_STATUSES: { value: TicketStatus; label: string }[] = [
  { value: 'Open', label: 'Open' },
  { value: 'InProgress', label: 'In Progress' },
  { value: 'OnHold', label: 'On Hold' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Closed', label: 'Closed' }
];

export const TICKET_PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' }
];

export const TICKET_CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: 'Technical', label: 'Technical' },
  { value: 'Billing', label: 'Billing' },
  { value: 'Account', label: 'Account' },
  { value: 'FeatureRequest', label: 'Feature Request' },
  { value: 'BugReport', label: 'Bug Report' },
  { value: 'General', label: 'General' }
];

export const USER_ROLES: UserRole[] = ['User', 'Agent', 'Admin'];

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  department?: string | null;
  isActive: boolean;
  createdAt: string;
  createdTicketCount: number;
  assignedTicketCount: number;
}

export interface UserSummaryDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserDto;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  department?: string | null;
}

export interface UpdateProfileRequest {
  fullName: string;
  department?: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  department?: string | null;
}

export interface UpdateUserRequest {
  fullName: string;
  role: UserRole;
  department?: string | null;
  isActive: boolean;
}

export interface TicketListItemDto {
  id: number;
  ticketNumber: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  createdBy: UserSummaryDto;
  assignedTo?: UserSummaryDto | null;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
}

export interface TicketCommentDto {
  id: number;
  content: string;
  isInternal: boolean;
  author: UserSummaryDto;
  createdAt: string;
}

export interface TicketHistoryDto {
  id: number;
  fieldName: string;
  oldValue?: string | null;
  newValue?: string | null;
  changedBy: UserSummaryDto;
  changedAt: string;
}

export interface TicketDetailDto {
  id: number;
  ticketNumber: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  createdBy: UserSummaryDto;
  assignedTo?: UserSummaryDto | null;
  resolutionNotes?: string | null;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  comments: TicketCommentDto[];
  history: TicketHistoryDto[];
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  priority: TicketPriority;
  category: TicketCategory;
  dueDate?: string | null;
  assignedToId?: number | null;
}

export interface UpdateTicketRequest {
  title: string;
  description: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  dueDate?: string | null;
  assignedToId?: number | null;
  updateAssignee?: boolean;
  resolutionNotes?: string | null;
}

export interface TicketQueryParams {
  search?: string;
  status?: TicketStatus | '';
  priority?: TicketPriority | '';
  category?: TicketCategory | '';
  assignedToId?: number | '';
  unassignedOnly?: boolean;
  mineOnly?: boolean;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ChartBucketDto {
  label: string;
  count: number;
  color: string;
}

export interface TrendPointDto {
  date: string;
  created: number;
  resolved: number;
}

export interface DashboardSummaryDto {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  onHoldTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  criticalAndHighTickets: number;
  unassignedTickets: number;
  averageResolutionHours: number;
  statusBreakdown: ChartBucketDto[];
  priorityBreakdown: ChartBucketDto[];
  categoryBreakdown: ChartBucketDto[];
  last7DaysTrend: TrendPointDto[];
  recentTickets: TicketListItemDto[];
  myAssignedTickets: TicketListItemDto[];
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
}

export function formatCategoryLabel(category: TicketCategory): string {
  return TICKET_CATEGORIES.find(c => c.value === category)?.label ?? category;
}

export function formatStatusLabel(status: TicketStatus): string {
  return TICKET_STATUSES.find(s => s.value === status)?.label ?? status;
}

export function getInitials(fullName: string): string {
  if (!fullName) return '?';
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('');
}
