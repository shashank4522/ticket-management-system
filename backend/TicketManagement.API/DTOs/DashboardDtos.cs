namespace TicketManagement.API.DTOs;

public class ChartBucketDto
{
    public string Label { get; set; } = string.Empty;
    public int Count { get; set; }
    public string Color { get; set; } = string.Empty;
}

public class TrendPointDto
{
    public string Date { get; set; } = string.Empty;
    public int Created { get; set; }
    public int Resolved { get; set; }
}

public class DashboardSummaryDto
{
    public int TotalTickets { get; set; }
    public int OpenTickets { get; set; }
    public int InProgressTickets { get; set; }
    public int OnHoldTickets { get; set; }
    public int ResolvedTickets { get; set; }
    public int ClosedTickets { get; set; }
    public int CriticalAndHighTickets { get; set; }
    public int UnassignedTickets { get; set; }
    public double AverageResolutionHours { get; set; }
    public IReadOnlyList<ChartBucketDto> StatusBreakdown { get; set; } = Array.Empty<ChartBucketDto>();
    public IReadOnlyList<ChartBucketDto> PriorityBreakdown { get; set; } = Array.Empty<ChartBucketDto>();
    public IReadOnlyList<ChartBucketDto> CategoryBreakdown { get; set; } = Array.Empty<ChartBucketDto>();
    public IReadOnlyList<TrendPointDto> Last7DaysTrend { get; set; } = Array.Empty<TrendPointDto>();
    public IReadOnlyList<TicketListItemDto> RecentTickets { get; set; } = Array.Empty<TicketListItemDto>();
    public IReadOnlyList<TicketListItemDto> MyAssignedTickets { get; set; } = Array.Empty<TicketListItemDto>();
}
