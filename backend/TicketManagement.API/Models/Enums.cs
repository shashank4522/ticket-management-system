namespace TicketManagement.API.Models;

public enum UserRole
{
    User,
    Agent,
    Admin
}

public enum TicketStatus
{
    Open,
    InProgress,
    OnHold,
    Resolved,
    Closed
}

public enum TicketPriority
{
    Low,
    Medium,
    High,
    Critical
}

public enum TicketCategory
{
    Technical,
    Billing,
    Account,
    FeatureRequest,
    BugReport,
    General
}
