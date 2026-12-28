-- ============================================================================
-- Ticket Management System - SQL Server Schema Script
-- Compatible with SQL Server 2019 / 2022 / LocalDB / SQL Server Express
-- ============================================================================
-- NOTE: The ASP.NET Core API automatically creates the schema and seeds
-- demo users/tickets on startup in Development mode via DbSeeder.
-- Run this script only if you want to provision the database manually in SSMS.
-- ============================================================================

IF DB_ID(N'TicketManagementDb') IS NULL
BEGIN
    CREATE DATABASE [TicketManagementDb];
END
GO

USE [TicketManagementDb];
GO

-- 1. Users Table
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Users] (
        [Id]           INT IDENTITY(1,1) NOT NULL,
        [FullName]     NVARCHAR(100)     NOT NULL,
        [Email]        NVARCHAR(150)     NOT NULL,
        [PasswordHash] NVARCHAR(500)     NOT NULL,
        [Role]         NVARCHAR(20)      NOT NULL CONSTRAINT [DF_Users_Role] DEFAULT (N'User'),
        [Department]   NVARCHAR(100)     NULL,
        [IsActive]     BIT               NOT NULL CONSTRAINT [DF_Users_IsActive] DEFAULT (1),
        [CreatedAt]    DATETIME2(7)      NOT NULL CONSTRAINT [DF_Users_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        [UpdatedAt]    DATETIME2(7)      NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [UQ_Users_Email] UNIQUE NONCLUSTERED ([Email] ASC),
        CONSTRAINT [CK_Users_Role] CHECK ([Role] IN (N'Admin', N'Agent', N'User'))
    );
END
GO

-- 2. Tickets Table
IF OBJECT_ID(N'dbo.Tickets', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Tickets] (
        [Id]              INT IDENTITY(1,1) NOT NULL,
        [TicketNumber]    NVARCHAR(20)      NOT NULL,
        [Title]           NVARCHAR(200)     NOT NULL,
        [Description]     NVARCHAR(MAX)     NOT NULL,
        [Status]          NVARCHAR(20)      NOT NULL CONSTRAINT [DF_Tickets_Status] DEFAULT (N'Open'),
        [Priority]        NVARCHAR(20)      NOT NULL CONSTRAINT [DF_Tickets_Priority] DEFAULT (N'Medium'),
        [Category]        NVARCHAR(50)      NOT NULL CONSTRAINT [DF_Tickets_Category] DEFAULT (N'Technical'),
        [CreatedById]     INT               NOT NULL,
        [AssignedToId]    INT               NULL,
        [ResolutionNotes] NVARCHAR(2000)    NULL,
        [DueDate]         DATETIME2(7)      NULL,
        [CreatedAt]       DATETIME2(7)      NOT NULL CONSTRAINT [DF_Tickets_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        [UpdatedAt]       DATETIME2(7)      NOT NULL CONSTRAINT [DF_Tickets_UpdatedAt] DEFAULT (SYSUTCDATETIME()),
        [ResolvedAt]      DATETIME2(7)      NULL,
        [ClosedAt]        DATETIME2(7)      NULL,
        CONSTRAINT [PK_Tickets] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [UQ_Tickets_TicketNumber] UNIQUE NONCLUSTERED ([TicketNumber] ASC),
        CONSTRAINT [FK_Tickets_Users_CreatedById] FOREIGN KEY ([CreatedById])
            REFERENCES [dbo].[Users] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Tickets_Users_AssignedToId] FOREIGN KEY ([AssignedToId])
            REFERENCES [dbo].[Users] ([Id]) ON DELETE SET NULL,
        CONSTRAINT [CK_Tickets_Status] CHECK ([Status] IN (N'Open', N'InProgress', N'OnHold', N'Resolved', N'Closed')),
        CONSTRAINT [CK_Tickets_Priority] CHECK ([Priority] IN (N'Low', N'Medium', N'High', N'Critical')),
        CONSTRAINT [CK_Tickets_Category] CHECK ([Category] IN (N'Technical', N'Billing', N'Account', N'FeatureRequest', N'BugReport', N'General'))
    );

    CREATE NONCLUSTERED INDEX [IX_Tickets_Status] ON [dbo].[Tickets] ([Status]);
    CREATE NONCLUSTERED INDEX [IX_Tickets_Priority] ON [dbo].[Tickets] ([Priority]);
    CREATE NONCLUSTERED INDEX [IX_Tickets_Category] ON [dbo].[Tickets] ([Category]);
    CREATE NONCLUSTERED INDEX [IX_Tickets_CreatedById] ON [dbo].[Tickets] ([CreatedById]);
    CREATE NONCLUSTERED INDEX [IX_Tickets_AssignedToId] ON [dbo].[Tickets] ([AssignedToId]);
    CREATE NONCLUSTERED INDEX [IX_Tickets_CreatedAt] ON [dbo].[Tickets] ([CreatedAt] DESC);
END
GO

-- 3. TicketComments Table
IF OBJECT_ID(N'dbo.TicketComments', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[TicketComments] (
        [Id]         INT IDENTITY(1,1) NOT NULL,
        [TicketId]   INT               NOT NULL,
        [AuthorId]   INT               NOT NULL,
        [Content]    NVARCHAR(2000)    NOT NULL,
        [IsInternal] BIT               NOT NULL CONSTRAINT [DF_TicketComments_IsInternal] DEFAULT (0),
        [CreatedAt]  DATETIME2(7)      NOT NULL CONSTRAINT [DF_TicketComments_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT [PK_TicketComments] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [FK_TicketComments_Tickets_TicketId] FOREIGN KEY ([TicketId])
            REFERENCES [dbo].[Tickets] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_TicketComments_Users_AuthorId] FOREIGN KEY ([AuthorId])
            REFERENCES [dbo].[Users] ([Id]) ON DELETE NO ACTION
    );

    CREATE NONCLUSTERED INDEX [IX_TicketComments_TicketId] ON [dbo].[TicketComments] ([TicketId]);
END
GO

-- 4. TicketHistories Table (Audit Trail)
IF OBJECT_ID(N'dbo.TicketHistories', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[TicketHistories] (
        [Id]          INT IDENTITY(1,1) NOT NULL,
        [TicketId]    INT               NOT NULL,
        [ChangedById] INT               NOT NULL,
        [FieldName]   NVARCHAR(50)      NOT NULL,
        [OldValue]    NVARCHAR(200)     NULL,
        [NewValue]    NVARCHAR(200)     NULL,
        [ChangedAt]   DATETIME2(7)      NOT NULL CONSTRAINT [DF_TicketHistories_ChangedAt] DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT [PK_TicketHistories] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [FK_TicketHistories_Tickets_TicketId] FOREIGN KEY ([TicketId])
            REFERENCES [dbo].[Tickets] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_TicketHistories_Users_ChangedById] FOREIGN KEY ([ChangedById])
            REFERENCES [dbo].[Users] ([Id]) ON DELETE NO ACTION
    );

    CREATE NONCLUSTERED INDEX [IX_TicketHistories_TicketId] ON [dbo].[TicketHistories] ([TicketId]);
END
GO

PRINT 'TicketManagementDb schema provisioned successfully.';
GO
