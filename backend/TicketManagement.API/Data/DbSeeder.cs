using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TicketManagement.API.Models;

namespace TicketManagement.API.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(ApplicationDbContext context)
    {
        if (await context.Users.AnyAsync())
        {
            return;
        }

        var hasher = new PasswordHasher<User>();
        var now = DateTime.UtcNow;

        var admin = new User
        {
            FullName = "Elena Vance",
            Email = "admin@ticketdesk.io",
            Role = UserRole.Admin,
            Department = "IT Operations",
            IsActive = true,
            CreatedAt = now.AddDays(-60)
        };
        admin.PasswordHash = hasher.HashPassword(admin, "Admin@123");

        var agent1 = new User
        {
            FullName = "Marcus Chen",
            Email = "agent@ticketdesk.io",
            Role = UserRole.Agent,
            Department = "Technical Support",
            IsActive = true,
            CreatedAt = now.AddDays(-45)
        };
        agent1.PasswordHash = hasher.HashPassword(agent1, "Agent@123");

        var agent2 = new User
        {
            FullName = "Priya Nair",
            Email = "priya.nair@ticketdesk.io",
            Role = UserRole.Agent,
            Department = "Customer Success",
            IsActive = true,
            CreatedAt = now.AddDays(-40)
        };
        agent2.PasswordHash = hasher.HashPassword(agent2, "Agent@123");

        var user1 = new User
        {
            FullName = "Jordan Blake",
            Email = "user@ticketdesk.io",
            Role = UserRole.User,
            Department = "Marketing",
            IsActive = true,
            CreatedAt = now.AddDays(-30)
        };
        user1.PasswordHash = hasher.HashPassword(user1, "User@123");

        var user2 = new User
        {
            FullName = "Sofia Morales",
            Email = "sofia.morales@ticketdesk.io",
            Role = UserRole.User,
            Department = "Finance",
            IsActive = true,
            CreatedAt = now.AddDays(-25)
        };
        user2.PasswordHash = hasher.HashPassword(user2, "User@123");

        context.Users.AddRange(admin, agent1, agent2, user1, user2);
        await context.SaveChangesAsync();

        var tickets = new List<Ticket>
        {
            new()
            {
                TicketNumber = "TKT-1001",
                Title = "SSO login returning 502 error on Chrome",
                Description = "Several users in the marketing team are encountering HTTP 502 Bad Gateway after authenticating through the corporate SSO portal on Chrome 131.",
                Status = TicketStatus.InProgress,
                Priority = TicketPriority.Critical,
                Category = TicketCategory.Technical,
                CreatedById = user1.Id,
                AssignedToId = agent1.Id,
                DueDate = now.AddDays(1),
                CreatedAt = now.AddDays(-2),
                UpdatedAt = now.AddHours(-3)
            },
            new()
            {
                TicketNumber = "TKT-1002",
                Title = "Monthly invoice missing tax breakdown line item",
                Description = "Our Q4 invoice PDF #INV-2026-884 does not include the GST breakdown needed by our accounting software for reconciliation.",
                Status = TicketStatus.Open,
                Priority = TicketPriority.High,
                Category = TicketCategory.Billing,
                CreatedById = user2.Id,
                AssignedToId = agent2.Id,
                DueDate = now.AddDays(2),
                CreatedAt = now.AddDays(-1),
                UpdatedAt = now.AddHours(-6)
            },
            new()
            {
                TicketNumber = "TKT-1003",
                Title = "Add CSV export option to analytics dashboard",
                Description = "Would love a one-click CSV export button on the weekly reporting dashboard so leadership can inspect metrics offline in Excel.",
                Status = TicketStatus.Open,
                Priority = TicketPriority.Low,
                Category = TicketCategory.FeatureRequest,
                CreatedById = user1.Id,
                AssignedToId = null,
                DueDate = now.AddDays(14),
                CreatedAt = now.AddDays(-5),
                UpdatedAt = now.AddDays(-5)
            },
            new()
            {
                TicketNumber = "TKT-1004",
                Title = "Unable to reset two-factor authentication device",
                Description = "I replaced my phone and lost access to the authenticator app. Please reset MFA for my account so I can re-enroll.",
                Status = TicketStatus.Resolved,
                Priority = TicketPriority.High,
                Category = TicketCategory.Account,
                CreatedById = user2.Id,
                AssignedToId = agent1.Id,
                ResolutionNotes = "Verified identity via secondary recovery channel, reset MFA enrollment token, and confirmed successful re-enrollment.",
                CreatedAt = now.AddDays(-6),
                UpdatedAt = now.AddDays(-5),
                ResolvedAt = now.AddDays(-5)
            },
            new()
            {
                TicketNumber = "TKT-1005",
                Title = "Date picker clips off-screen on mobile Safari",
                Description = "When editing the due date field on iPhone 15 in Safari, the calendar popover extends past the right viewport edge.",
                Status = TicketStatus.OnHold,
                Priority = TicketPriority.Medium,
                Category = TicketCategory.BugReport,
                CreatedById = user1.Id,
                AssignedToId = agent1.Id,
                DueDate = now.AddDays(5),
                CreatedAt = now.AddDays(-4),
                UpdatedAt = now.AddDays(-1)
            },
            new()
            {
                TicketNumber = "TKT-1006",
                Title = "Request read-only access for external auditor",
                Description = "Please provision a temporary read-only reporting account for our annual compliance audit running Jan 5 - Jan 19.",
                Status = TicketStatus.Closed,
                Priority = TicketPriority.Medium,
                Category = TicketCategory.Account,
                CreatedById = user2.Id,
                AssignedToId = agent2.Id,
                ResolutionNotes = "Provisioned time-boxed read-only credentials with automatic expiry on Jan 19 and shared onboarding checklist.",
                CreatedAt = now.AddDays(-10),
                UpdatedAt = now.AddDays(-8),
                ResolvedAt = now.AddDays(-8),
                ClosedAt = now.AddDays(-7)
            },
            new()
            {
                TicketNumber = "TKT-1007",
                Title = "Email notification delayed by 30+ minutes",
                Description = "Ticket assignment alert emails are arriving noticeably late compared to in-app notifications.",
                Status = TicketStatus.Resolved,
                Priority = TicketPriority.Medium,
                Category = TicketCategory.Technical,
                CreatedById = user1.Id,
                AssignedToId = agent2.Id,
                ResolutionNotes = "Cleared stalled SMTP relay worker queue and scaled background dispatcher from 1 to 3 instances.",
                CreatedAt = now.AddDays(-3),
                UpdatedAt = now.AddDays(-2),
                ResolvedAt = now.AddDays(-2)
            },
            new()
            {
                TicketNumber = "TKT-1008",
                Title = "Onboarding guide link returns 404 from welcome email",
                Description = "New hires clicking the 'Getting Started' button in the automated welcome email land on a 404 page.",
                Status = TicketStatus.Open,
                Priority = TicketPriority.High,
                Category = TicketCategory.General,
                CreatedById = user2.Id,
                AssignedToId = null,
                DueDate = now.AddDays(3),
                CreatedAt = now.AddHours(-12),
                UpdatedAt = now.AddHours(-12)
            }
        };

        context.Tickets.AddRange(tickets);
        await context.SaveChangesAsync();

        var comments = new List<TicketComment>
        {
            new()
            {
                TicketId = tickets[0].Id,
                AuthorId = agent1.Id,
                Content = "I've reproduced the 502 on the OAuth callback endpoint and am checking the reverse proxy timeout configuration now.",
                IsInternal = false,
                CreatedAt = now.AddDays(-1).AddHours(2)
            },
            new()
            {
                TicketId = tickets[0].Id,
                AuthorId = admin.Id,
                Content = "Upstream identity provider rotated certificates earlier today — verify thumbprint cache refresh.",
                IsInternal = true,
                CreatedAt = now.AddHours(-3)
            },
            new()
            {
                TicketId = tickets[3].Id,
                AuthorId = user2.Id,
                Content = "Confirmed, I can sign in with my new authenticator device now. Thanks for the fast help!",
                IsInternal = false,
                CreatedAt = now.AddDays(-5).AddHours(1)
            },
            new()
            {
                TicketId = tickets[4].Id,
                AuthorId = agent1.Id,
                Content = "Waiting on updated UI library patch from the frontend team before rolling out the fix.",
                IsInternal = false,
                CreatedAt = now.AddDays(-1)
            }
        };

        var histories = new List<TicketHistory>
        {
            new()
            {
                TicketId = tickets[0].Id,
                ChangedById = user1.Id,
                FieldName = "Ticket",
                OldValue = null,
                NewValue = "Created",
                ChangedAt = tickets[0].CreatedAt
            },
            new()
            {
                TicketId = tickets[0].Id,
                ChangedById = admin.Id,
                FieldName = "AssignedTo",
                OldValue = "Unassigned",
                NewValue = agent1.FullName,
                ChangedAt = tickets[0].CreatedAt.AddMinutes(25)
            },
            new()
            {
                TicketId = tickets[0].Id,
                ChangedById = agent1.Id,
                FieldName = "Status",
                OldValue = "Open",
                NewValue = "InProgress",
                ChangedAt = tickets[0].CreatedAt.AddHours(2)
            },
            new()
            {
                TicketId = tickets[3].Id,
                ChangedById = agent1.Id,
                FieldName = "Status",
                OldValue = "InProgress",
                NewValue = "Resolved",
                ChangedAt = tickets[3].ResolvedAt!.Value
            },
            new()
            {
                TicketId = tickets[5].Id,
                ChangedById = agent2.Id,
                FieldName = "Status",
                OldValue = "Resolved",
                NewValue = "Closed",
                ChangedAt = tickets[5].ClosedAt!.Value
            }
        };

        context.TicketComments.AddRange(comments);
        context.TicketHistories.AddRange(histories);
        await context.SaveChangesAsync();
    }
}
