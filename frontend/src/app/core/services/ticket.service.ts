import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateTicketRequest,
  PagedResult,
  TicketCommentDto,
  TicketDetailDto,
  TicketListItemDto,
  TicketQueryParams,
  TicketStatus,
  UpdateTicketRequest
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/tickets`;

  private buildQueryParams(query: TicketQueryParams): HttpParams {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.status) params = params.set('status', query.status);
    if (query.priority) params = params.set('priority', query.priority);
    if (query.category) params = params.set('category', query.category);
    if (query.assignedToId) params = params.set('assignedToId', String(query.assignedToId));
    if (query.unassignedOnly) params = params.set('unassignedOnly', 'true');
    if (query.mineOnly) params = params.set('mineOnly', 'true');
    if (query.sortBy) params = params.set('sortBy', query.sortBy);
    if (query.sortDirection) params = params.set('sortDirection', query.sortDirection);
    if (query.page) params = params.set('page', String(query.page));
    if (query.pageSize) params = params.set('pageSize', String(query.pageSize));
    return params;
  }

  getTickets(query: TicketQueryParams): Observable<PagedResult<TicketListItemDto>> {
    return this.http.get<PagedResult<TicketListItemDto>>(this.apiUrl, { params: this.buildQueryParams(query) });
  }

  exportTicketsCsv(query: TicketQueryParams): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/export`, {
      params: this.buildQueryParams(query),
      responseType: 'blob'
    });
  }

  getTicketById(id: number): Observable<TicketDetailDto> {
    return this.http.get<TicketDetailDto>(`${this.apiUrl}/${id}`);
  }

  createTicket(request: CreateTicketRequest): Observable<TicketDetailDto> {
    return this.http.post<TicketDetailDto>(this.apiUrl, request);
  }

  updateTicket(id: number, request: UpdateTicketRequest): Observable<TicketDetailDto> {
    return this.http.put<TicketDetailDto>(`${this.apiUrl}/${id}`, request);
  }

  assignTicket(id: number, assignedToId: number | null): Observable<TicketDetailDto> {
    return this.http.patch<TicketDetailDto>(`${this.apiUrl}/${id}/assign`, { assignedToId });
  }

  updateStatus(id: number, status: TicketStatus, resolutionNotes?: string | null): Observable<TicketDetailDto> {
    return this.http.patch<TicketDetailDto>(`${this.apiUrl}/${id}/status`, { status, resolutionNotes });
  }

  deleteTicket(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  addComment(ticketId: number, content: string, isInternal = false): Observable<TicketCommentDto> {
    return this.http.post<TicketCommentDto>(`${this.apiUrl}/${ticketId}/comments`, { content, isInternal });
  }
}
