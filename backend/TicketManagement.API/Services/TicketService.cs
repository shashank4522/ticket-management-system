using Microsoft.EntityFrameworkCore;
using TicketManagement.API.Data;
using TicketManagement.API.DTOs;
using TicketManagement.API.Models;

namespace TicketManagement.API.Services;

public class TicketService : ITicketService
{
    private readonly ApplicationDbContext _context;

    public TicketService(ApplicationDbContext context)
    {
        _context = context;
    }

    private IQueryable<Ticket> BuildFilteredQuery(TicketQueryParams query, int currentUserId, UserRole currentRole)
    {
        IQueryable<Ticket> tickets = _context.Tickets
            .AsNoTracking()
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo);

        // Role-based visibility: standard users only see tickets they created
        if (currentRole == UserRole.User)
        {
            tickets = tickets.Where(t => t.CreatedById == currentUserId);
        }
        else if (query.MineOnly)
        {
            tickets = tickets.Where(t => t.AssignedToId == currentUserId);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            tickets = tickets.Where(t =>
                t.Title.ToLower().Contains(term) ||
                t.TicketNumber.ToLower().Contains(term) ||
                t.Description.ToLower().Contains(term));
        }

        if (query.Status.HasValue)
        {
            tickets = tickets.Where(t => t.Status == query.Status.Value);
        }

        if (query.Priority.HasValue)
        {
            tickets = tickets.Where(t => t.Priority == query.Priority.Value);
        }

        if (query.Category.HasValue)
        {
            tickets = tickets.Where(t => t.Category == query.Category.Value);
        }

        if (query.UnassignedOnly)
        {
            tickets = tickets.Where(t => t.AssignedToId == null);
        }
        else if (query.AssignedToId.HasValue)
        {
            tickets = tickets.Where(t => t.AssignedToId == query.AssignedToId.Value);
        }

        return tickets;
    }

    public async Task<PagedResult<TicketListItemDto>> GetTicketsAsync(
        TicketQueryParams query,
        int currentUserId,
        UserRole currentRole)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var tickets = BuildFilteredQuery(query, currentUserId, currentRole);

        var totalCount = await tickets.CountAsync();

        var isAsc = string.Equals(query.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);
        tickets = (query.SortBy?.ToLowerInvariant()) switch
        {
            "title" => isAsc ? tickets.OrderBy(t => t.Title) : tickets.OrderByDescending(t => t.Title),
            "status" => isAsc ? tickets.OrderBy(t => t.Status) : tickets.OrderByDescending(t => t.Status),
            "priority" => isAsc ? tickets.OrderBy(t => t.Priority) : tickets.OrderByDescending(t => t.Priority),
            "updatedat" => isAsc ? tickets.OrderBy(t => t.UpdatedAt) : tickets.OrderByDescending(t => t.UpdatedAt),
            "ticketnumber" => isAsc ? tickets.OrderBy(t => t.TicketNumber) : tickets.OrderByDescending(t => t.TicketNumber),
            _ => isAsc ? tickets.OrderBy(t => t.CreatedAt) : tickets.OrderByDescending(t => t.CreatedAt)
        };

        var items = await tickets
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TicketListItemDto
            {
                Id = t.Id,
                TicketNumber = t.TicketNumber,
                Title = t.Title,
                Status = t.Status,
                Priority = t.Priority,
                Category = t.Category,
                CreatedBy = new UserSummaryDto
                {
                    Id = t.CreatedBy.Id,
                    FullName = t.CreatedBy.FullName,
                    Email = t.CreatedBy.Email,
                    Role = t.CreatedBy.Role
                },
                AssignedTo = t.AssignedTo == null ? null : new UserSummaryDto
                {
                    Id = t.AssignedTo.Id,
                    FullName = t.AssignedTo.FullName,
                    Email = t.AssignedTo.Email,
                    Role = t.AssignedTo.Role
                },
                DueDate = t.DueDate,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                CommentCount = currentRole == UserRole.User
                    ? t.Comments.Count(c => !c.IsInternal)
                    : t.Comments.Count
            })
            .ToListAsync();

        return new PagedResult<TicketListItemDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<TicketDetailDto?> GetTicketByIdAsync(int id, int currentUserId, UserRole currentRole)
    {
        var ticket = await _context.Tickets
            .AsNoTracking()
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .Include(t => t.Comments)
                .ThenInclude(c => c.Author)
            .Include(t => t.History)
                .ThenInclude(h => h.ChangedBy)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (ticket == null)
        {
            return null;
        }

        if (currentRole == UserRole.User && ticket.CreatedById != currentUserId)
        {
            throw new UnauthorizedAccessException("You do not have permission to view this ticket.");
        }

        return MapToDetailDto(ticket, currentRole);
    }

    public async Task<TicketDetailDto> CreateTicketAsync(
        CreateTicketRequest request,
        int currentUserId,
        UserRole currentRole)
    {
        int? assignedToId = null;
        if (currentRole != UserRole.User && request.AssignedToId.HasValue)
        {
            var assignee = await _context.Users.FirstOrDefaultAsync(u =>
                u.Id == request.AssignedToId.Value &&
                u.IsActive &&
                (u.Role == UserRole.Admin || u.Role == UserRole.Agent));

            if (assignee == null)
            {
                throw new ArgumentException("Selected assignee must be an active Agent or Admin.");
            }
            assignedToId = assignee.Id;
        }

        var nextSeq = (await _context.Tickets.MaxAsync(t => (int?)t.Id) ?? 0) + 1001;
        var ticketNumber = $"TKT-{nextSeq}";
        while (await _context.Tickets.AnyAsync(t => t.TicketNumber == ticketNumber))
        {
            nextSeq++;
            ticketNumber = $"TKT-{nextSeq}";
        }

        var now = DateTime.UtcNow;
        var ticket = new Ticket
        {
            TicketNumber = ticketNumber,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Priority = request.Priority,
            Category = request.Category,
            Status = TicketStatus.Open,
            CreatedById = currentUserId,
            AssignedToId = assignedToId,
            DueDate = request.DueDate,
            CreatedAt = now,
            UpdatedAt = now
        };

        _context.Tickets.Add(ticket);
        await _context.SaveChangesAsync();

        _context.TicketHistories.Add(new TicketHistory
        {
            TicketId = ticket.Id,
            ChangedById = currentUserId,
            FieldName = "Ticket",
            OldValue = null,
            NewValue = $"Created ({ticket.Priority} priority)",
            ChangedAt = now
        });

        if (assignedToId.HasValue)
        {
            var assigneeName = await _context.Users
                .Where(u => u.Id == assignedToId.Value)
                .Select(u => u.FullName)
                .FirstOrDefaultAsync();

            _context.TicketHistories.Add(new TicketHistory
            {
                TicketId = ticket.Id,
                ChangedById = currentUserId,
                FieldName = "AssignedTo",
                OldValue = "Unassigned",
                NewValue = assigneeName,
                ChangedAt = now
            });
        }

        await _context.SaveChangesAsync();

        return (await GetTicketByIdAsync(ticket.Id, currentUserId, currentRole))!;
    }

    public async Task<TicketDetailDto?> UpdateTicketAsync(
        int id,
        UpdateTicketRequest request,
        int currentUserId,
        UserRole currentRole)
    {
        var ticket = await _context.Tickets
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (ticket == null)
        {
            return null;
        }

        var isStaff = currentRole is UserRole.Admin or UserRole.Agent;
        if (!isStaff && ticket.CreatedById != currentUserId)
        {
            throw new UnauthorizedAccessException("You do not have permission to edit this ticket.");
        }

        if (!isStaff && ticket.Status != TicketStatus.Open)
        {
            throw new InvalidOperationException("Only Open tickets can be edited by the requester.");
        }

        var now = DateTime.UtcNow;
        var historyEntries = new List<TicketHistory>();

        var newTitle = request.Title.Trim();
        if (ticket.Title != newTitle)
        {
            historyEntries.Add(BuildHistory(ticket.Id, currentUserId, "Title", Truncate(ticket.Title), Truncate(newTitle), now));
            ticket.Title = newTitle;
        }

        ticket.Description = request.Description.Trim();

        if (request.Category.HasValue && ticket.Category != request.Category.Value)
        {
            historyEntries.Add(BuildHistory(ticket.Id, currentUserId, "Category", ticket.Category.ToString(), request.Category.Value.ToString(), now));
            ticket.Category = request.Category.Value;
        }

        if (request.Priority.HasValue && ticket.Priority != request.Priority.Value)
        {
            historyEntries.Add(BuildHistory(ticket.Id, currentUserId, "Priority", ticket.Priority.ToString(), request.Priority.Value.ToString(), now));
            ticket.Priority = request.Priority.Value;
        }

        ticket.DueDate = request.DueDate;

        if (isStaff)
        {
            if (request.Status.HasValue && ticket.Status != request.Status.Value)
            {
                ApplyStatusChange(ticket, request.Status.Value, currentUserId, now, historyEntries);
            }

            if (request.UpdateAssignee && ticket.AssignedToId != request.AssignedToId)
            {
                await ApplyAssigneeChangeAsync(ticket, request.AssignedToId, currentUserId, now, historyEntries);
            }

            if (request.ResolutionNotes != null)
            {
                ticket.ResolutionNotes = string.IsNullOrWhiteSpace(request.ResolutionNotes)
                    ? null
                    : request.ResolutionNotes.Trim();
            }
        }

        ticket.UpdatedAt = now;
        if (historyEntries.Count > 0)
        {
            _context.TicketHistories.AddRange(historyEntries);
        }

        await _context.SaveChangesAsync();
        return await GetTicketByIdAsync(ticket.Id, currentUserId, currentRole);
    }

    public async Task<TicketDetailDto?> AssignTicketAsync(int id, int? assignedToId, int currentUserId)
    {
        var ticket = await _context.Tickets
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (ticket == null)
        {
            return null;
        }

        var now = DateTime.UtcNow;
        var historyEntries = new List<TicketHistory>();

        if (ticket.AssignedToId != assignedToId)
        {
            await ApplyAssigneeChangeAsync(ticket, assignedToId, currentUserId, now, historyEntries);
            ticket.UpdatedAt = now;
            _context.TicketHistories.AddRange(historyEntries);
            await _context.SaveChangesAsync();
        }

        return await GetTicketByIdAsync(ticket.Id, currentUserId, UserRole.Admin);
    }

    public async Task<TicketDetailDto?> UpdateStatusAsync(int id, UpdateTicketStatusRequest request, int currentUserId)
    {
        var ticket = await _context.Tickets.FirstOrDefaultAsync(t => t.Id == id);
        if (ticket == null)
        {
            return null;
        }

        var now = DateTime.UtcNow;
        var historyEntries = new List<TicketHistory>();

        if (ticket.Status != request.Status)
        {
            ApplyStatusChange(ticket, request.Status, currentUserId, now, historyEntries);
        }

        if (request.ResolutionNotes != null)
        {
            ticket.ResolutionNotes = string.IsNullOrWhiteSpace(request.ResolutionNotes)
                ? null
                : request.ResolutionNotes.Trim();
        }

        ticket.UpdatedAt = now;
        if (historyEntries.Count > 0)
        {
            _context.TicketHistories.AddRange(historyEntries);
        }

        await _context.SaveChangesAsync();
        return await GetTicketByIdAsync(ticket.Id, currentUserId, UserRole.Admin);
    }

    public async Task<bool> DeleteTicketAsync(int id, int currentUserId, UserRole currentRole)
    {
        var ticket = await _context.Tickets.FirstOrDefaultAsync(t => t.Id == id);
        if (ticket == null)
        {
            return false;
        }

        if (currentRole != UserRole.Admin &&
            !(currentRole == UserRole.User && ticket.CreatedById == currentUserId && ticket.Status == TicketStatus.Open))
        {
            throw new UnauthorizedAccessException("Only administrators or the creator of an Open ticket can delete it.");
        }

        _context.Tickets.Remove(ticket);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<TicketCommentDto?> AddCommentAsync(
        int ticketId,
        CreateCommentRequest request,
        int currentUserId,
        UserRole currentRole)
    {
        var ticket = await _context.Tickets.FirstOrDefaultAsync(t => t.Id == ticketId);
        if (ticket == null)
        {
            return null;
        }

        if (currentRole == UserRole.User && ticket.CreatedById != currentUserId)
        {
            throw new UnauthorizedAccessException("You do not have permission to comment on this ticket.");
        }

        var isInternal = currentRole != UserRole.User && request.IsInternal;
        var now = DateTime.UtcNow;

        var comment = new TicketComment
        {
            TicketId = ticketId,
            AuthorId = currentUserId,
            Content = request.Content.Trim(),
            IsInternal = isInternal,
            CreatedAt = now
        };

        ticket.UpdatedAt = now;
        _context.TicketComments.Add(comment);
        await _context.SaveChangesAsync();

        var author = await _context.Users.AsNoTracking().FirstAsync(u => u.Id == currentUserId);
        return new TicketCommentDto
        {
            Id = comment.Id,
            Content = comment.Content,
            IsInternal = comment.IsInternal,
            CreatedAt = comment.CreatedAt,
            Author = new UserSummaryDto
            {
                Id = author.Id,
                FullName = author.FullName,
                Email = author.Email,
                Role = author.Role
            }
        };
    }

    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync(int currentUserId, UserRole currentRole)
    {
        IQueryable<Ticket> baseQuery = _context.Tickets.AsNoTracking();
        if (currentRole == UserRole.User)
        {
            baseQuery = baseQuery.Where(t => t.CreatedById == currentUserId);
        }

        var allTickets = await baseQuery
            .Select(t => new
            {
                t.Status,
                t.Priority,
                t.Category,
                t.AssignedToId,
                t.CreatedAt,
                t.ResolvedAt
            })
            .ToListAsync();

        var openCount = allTickets.Count(t => t.Status == TicketStatus.Open);
        var inProgressCount = allTickets.Count(t => t.Status == TicketStatus.InProgress);
        var onHoldCount = allTickets.Count(t => t.Status == TicketStatus.OnHold);
        var resolvedCount = allTickets.Count(t => t.Status == TicketStatus.Resolved);
        var closedCount = allTickets.Count(t => t.Status == TicketStatus.Closed);

        var resolvedDurations = allTickets
            .Where(t => t.ResolvedAt.HasValue && t.ResolvedAt.Value >= t.CreatedAt)
            .Select(t => (t.ResolvedAt!.Value - t.CreatedAt).TotalHours)
            .ToList();

        var avgResolutionHours = resolvedDurations.Count > 0
            ? Math.Round(resolvedDurations.Average(), 1)
            : 0;

        var statusBreakdown = new List<ChartBucketDto>
        {
            new() { Label = "Open", Count = openCount, Color = "#3b82f6" },
            new() { Label = "In Progress", Count = inProgressCount, Color = "#f59e0b" },
            new() { Label = "On Hold", Count = onHoldCount, Color = "#8b5cf6" },
            new() { Label = "Resolved", Count = resolvedCount, Color = "#10b981" },
            new() { Label = "Closed", Count = closedCount, Color = "#64748b" }
        };

        var priorityBreakdown = new List<ChartBucketDto>
        {
            new() { Label = "Low", Count = allTickets.Count(t => t.Priority == TicketPriority.Low), Color = "#64748b" },
            new() { Label = "Medium", Count = allTickets.Count(t => t.Priority == TicketPriority.Medium), Color = "#3b82f6" },
            new() { Label = "High", Count = allTickets.Count(t => t.Priority == TicketPriority.High), Color = "#f97316" },
            new() { Label = "Critical", Count = allTickets.Count(t => t.Priority == TicketPriority.Critical), Color = "#ef4444" }
        };

        var categoryColors = new Dictionary<TicketCategory, string>
        {
            [TicketCategory.Technical] = "#4f46e5",
            [TicketCategory.Billing] = "#0ea5e9",
            [TicketCategory.Account] = "#10b981",
            [TicketCategory.FeatureRequest] = "#8b5cf6",
            [TicketCategory.BugReport] = "#ef4444",
            [TicketCategory.General] = "#64748b"
        };

        var categoryBreakdown = Enum.GetValues<TicketCategory>()
            .Select(cat => new ChartBucketDto
            {
                Label = FormatEnumLabel(cat.ToString()),
                Count = allTickets.Count(t => t.Category == cat),
                Color = categoryColors[cat]
            })
            .ToList();

        var today = DateTime.UtcNow.Date;
        var trend = Enumerable.Range(0, 7)
            .Select(offset => today.AddDays(-(6 - offset)))
            .Select(day => new TrendPointDto
            {
                Date = day.ToString("MMM dd"),
                Created = allTickets.Count(t => t.CreatedAt.Date == day),
                Resolved = allTickets.Count(t => t.ResolvedAt.HasValue && t.ResolvedAt.Value.Date == day)
            })
            .ToList();

        var recentTickets = await baseQuery
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .OrderByDescending(t => t.UpdatedAt)
            .Take(6)
            .Select(t => new TicketListItemDto
            {
                Id = t.Id,
                TicketNumber = t.TicketNumber,
                Title = t.Title,
                Status = t.Status,
                Priority = t.Priority,
                Category = t.Category,
                CreatedBy = new UserSummaryDto
                {
                    Id = t.CreatedBy.Id,
                    FullName = t.CreatedBy.FullName,
                    Email = t.CreatedBy.Email,
                    Role = t.CreatedBy.Role
                },
                AssignedTo = t.AssignedTo == null ? null : new UserSummaryDto
                {
                    Id = t.AssignedTo.Id,
                    FullName = t.AssignedTo.FullName,
                    Email = t.AssignedTo.Email,
                    Role = t.AssignedTo.Role
                },
                DueDate = t.DueDate,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                CommentCount = currentRole == UserRole.User
                    ? t.Comments.Count(c => !c.IsInternal)
                    : t.Comments.Count
            })
            .ToListAsync();

        var myAssigned = new List<TicketListItemDto>();
        if (currentRole is UserRole.Admin or UserRole.Agent)
        {
            myAssigned = await _context.Tickets
                .AsNoTracking()
                .Include(t => t.CreatedBy)
                .Include(t => t.AssignedTo)
                .Where(t => t.AssignedToId == currentUserId &&
                            t.Status != TicketStatus.Closed &&
                            t.Status != TicketStatus.Resolved)
                .OrderByDescending(t => t.UpdatedAt)
                .Take(5)
                .Select(t => new TicketListItemDto
                {
                    Id = t.Id,
                    TicketNumber = t.TicketNumber,
                    Title = t.Title,
                    Status = t.Status,
                    Priority = t.Priority,
                    Category = t.Category,
                    CreatedBy = new UserSummaryDto
                    {
                        Id = t.CreatedBy.Id,
                        FullName = t.CreatedBy.FullName,
                        Email = t.CreatedBy.Email,
                        Role = t.CreatedBy.Role
                    },
                    AssignedTo = t.AssignedTo == null ? null : new UserSummaryDto
                    {
                        Id = t.AssignedTo.Id,
                        FullName = t.AssignedTo.FullName,
                        Email = t.AssignedTo.Email,
                        Role = t.AssignedTo.Role
                    },
                    DueDate = t.DueDate,
                    CreatedAt = t.CreatedAt,
                    UpdatedAt = t.UpdatedAt,
                    CommentCount = t.Comments.Count
                })
                .ToListAsync();
        }

        return new DashboardSummaryDto
        {
            TotalTickets = allTickets.Count,
            OpenTickets = openCount,
            InProgressTickets = inProgressCount,
            OnHoldTickets = onHoldCount,
            ResolvedTickets = resolvedCount,
            ClosedTickets = closedCount,
            CriticalAndHighTickets = allTickets.Count(t =>
                (t.Priority == TicketPriority.High || t.Priority == TicketPriority.Critical) &&
                t.Status != TicketStatus.Closed &&
                t.Status != TicketStatus.Resolved),
            UnassignedTickets = allTickets.Count(t =>
                t.AssignedToId == null &&
                t.Status != TicketStatus.Closed &&
                t.Status != TicketStatus.Resolved),
            AverageResolutionHours = avgResolutionHours,
            StatusBreakdown = statusBreakdown,
            PriorityBreakdown = priorityBreakdown,
            CategoryBreakdown = categoryBreakdown,
            Last7DaysTrend = trend,
            RecentTickets = recentTickets,
            MyAssignedTickets = myAssigned
        };
    }

    private void ApplyStatusChange(
        Ticket ticket,
        TicketStatus newStatus,
        int changedById,
        DateTime now,
        List<TicketHistory> historyEntries)
    {
        historyEntries.Add(BuildHistory(ticket.Id, changedById, "Status", ticket.Status.ToString(), newStatus.ToString(), now));
        ticket.Status = newStatus;

        if (newStatus == TicketStatus.Resolved && !ticket.ResolvedAt.HasValue)
        {
            ticket.ResolvedAt = now;
        }
        else if (newStatus == TicketStatus.Closed)
        {
            ticket.ResolvedAt ??= now;
            ticket.ClosedAt = now;
        }
        else if (newStatus is TicketStatus.Open or TicketStatus.InProgress or TicketStatus.OnHold)
        {
            ticket.ClosedAt = null;
            if (newStatus == TicketStatus.Open)
            {
                ticket.ResolvedAt = null;
            }
        }
    }

    private async Task ApplyAssigneeChangeAsync(
        Ticket ticket,
        int? newAssigneeId,
        int changedById,
        DateTime now,
        List<TicketHistory> historyEntries)
    {
        string? newName = "Unassigned";
        if (newAssigneeId.HasValue)
        {
            var assignee = await _context.Users.FirstOrDefaultAsync(u =>
                u.Id == newAssigneeId.Value &&
                u.IsActive &&
                (u.Role == UserRole.Admin || u.Role == UserRole.Agent));

            if (assignee == null)
            {
                throw new ArgumentException("Selected assignee must be an active Agent or Admin.");
            }
            newName = assignee.FullName;
        }

        var oldName = ticket.AssignedTo?.FullName ?? "Unassigned";
        historyEntries.Add(BuildHistory(ticket.Id, changedById, "AssignedTo", oldName, newName, now));
        ticket.AssignedToId = newAssigneeId;
    }

    private static TicketHistory BuildHistory(
        int ticketId,
        int changedById,
        string fieldName,
        string? oldValue,
        string? newValue,
        DateTime changedAt) => new()
    {
        TicketId = ticketId,
        ChangedById = changedById,
        FieldName = fieldName,
        OldValue = oldValue,
        NewValue = newValue,
        ChangedAt = changedAt
    };

    private static TicketDetailDto MapToDetailDto(Ticket ticket, UserRole currentRole)
    {
        var visibleComments = currentRole == UserRole.User
            ? ticket.Comments.Where(c => !c.IsInternal)
            : ticket.Comments;

        return new TicketDetailDto
        {
            Id = ticket.Id,
            TicketNumber = ticket.TicketNumber,
            Title = ticket.Title,
            Description = ticket.Description,
            Status = ticket.Status,
            Priority = ticket.Priority,
            Category = ticket.Category,
            CreatedBy = new UserSummaryDto
            {
                Id = ticket.CreatedBy.Id,
                FullName = ticket.CreatedBy.FullName,
                Email = ticket.CreatedBy.Email,
                Role = ticket.CreatedBy.Role
            },
            AssignedTo = ticket.AssignedTo == null ? null : new UserSummaryDto
            {
                Id = ticket.AssignedTo.Id,
                FullName = ticket.AssignedTo.FullName,
                Email = ticket.AssignedTo.Email,
                Role = ticket.AssignedTo.Role
            },
            ResolutionNotes = ticket.ResolutionNotes,
            DueDate = ticket.DueDate,
            CreatedAt = ticket.CreatedAt,
            UpdatedAt = ticket.UpdatedAt,
            ResolvedAt = ticket.ResolvedAt,
            ClosedAt = ticket.ClosedAt,
            Comments = visibleComments
                .OrderBy(c => c.CreatedAt)
                .Select(c => new TicketCommentDto
                {
                    Id = c.Id,
                    Content = c.Content,
                    IsInternal = c.IsInternal,
                    CreatedAt = c.CreatedAt,
                    Author = new UserSummaryDto
                    {
                        Id = c.Author.Id,
                        FullName = c.Author.FullName,
                        Email = c.Author.Email,
                        Role = c.Author.Role
                    }
                })
                .ToList(),
            History = ticket.History
                .OrderByDescending(h => h.ChangedAt)
                .Select(h => new TicketHistoryDto
                {
                    Id = h.Id,
                    FieldName = h.FieldName,
                    OldValue = h.OldValue,
                    NewValue = h.NewValue,
                    ChangedAt = h.ChangedAt,
                    ChangedBy = new UserSummaryDto
                    {
                        Id = h.ChangedBy.Id,
                        FullName = h.ChangedBy.FullName,
                        Email = h.ChangedBy.Email,
                        Role = h.ChangedBy.Role
                    }
                })
                .ToList()
        };
    }

    public async Task<byte[]> ExportTicketsCsvAsync(TicketQueryParams query, int currentUserId, UserRole currentRole)
    {
        var tickets = await BuildFilteredQuery(query, currentUserId, currentRole)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new
            {
                t.TicketNumber,
                t.Title,
                t.Status,
                t.Priority,
                t.Category,
                Requester = t.CreatedBy.FullName,
                Assignee = t.AssignedTo != null ? t.AssignedTo.FullName : "Unassigned",
                t.DueDate,
                t.CreatedAt,
                t.UpdatedAt,
                t.ResolvedAt
            })
            .ToListAsync();

        var sb = new System.Text.StringBuilder();
        sb.AppendLine("Ticket Number,Title,Status,Priority,Category,Requester,Assignee,Due Date,Created At,Updated At,Resolved At");

        foreach (var t in tickets)
        {
            sb.Append(EscapeCsv(t.TicketNumber)).Append(',');
            sb.Append(EscapeCsv(t.Title)).Append(',');
            sb.Append(EscapeCsv(t.Status.ToString())).Append(',');
            sb.Append(EscapeCsv(t.Priority.ToString())).Append(',');
            sb.Append(EscapeCsv(FormatEnumLabel(t.Category.ToString()))).Append(',');
            sb.Append(EscapeCsv(t.Requester)).Append(',');
            sb.Append(EscapeCsv(t.Assignee)).Append(',');
            sb.Append(EscapeCsv(t.DueDate?.ToString("yyyy-MM-dd") ?? "")).Append(',');
            sb.Append(EscapeCsv(t.CreatedAt.ToString("yyyy-MM-dd HH:mm"))).Append(',');
            sb.Append(EscapeCsv(t.UpdatedAt.ToString("yyyy-MM-dd HH:mm"))).Append(',');
            sb.AppendLine(EscapeCsv(t.ResolvedAt?.ToString("yyyy-MM-dd HH:mm") ?? ""));
        }

        var preamble = System.Text.Encoding.UTF8.GetPreamble();
        var body = System.Text.Encoding.UTF8.GetBytes(sb.ToString());
        return preamble.Concat(body).ToArray();
    }

    private static string EscapeCsv(string value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;
        if (value[0] is '=' or '+' or '-' or '@')
        {
            value = "'" + value;
        }
        var escaped = value.Replace("\"", "\"\"");
        return $"\"{escaped}\"";
    }

    private static string Truncate(string value, int maxLength = 190) =>
        value.Length <= maxLength ? value : value[..maxLength] + "...";

    private static string FormatEnumLabel(string value)
    {
        return value switch
        {
            "FeatureRequest" => "Feature Request",
            "BugReport" => "Bug Report",
            _ => value
        };
    }
}
