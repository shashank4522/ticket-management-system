# Ticket Management System (TicketDesk)

[![CI](https://github.com/shashank4522/ticket-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/shashank4522/ticket-management-system/actions/workflows/ci.yml)
![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4?logo=dotnet&logoColor=white)
![Angular 18](https://img.shields.io/badge/Angular-18-DD0031?logo=angular&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-2022-CC2927?logo=microsoftsqlserver&logoColor=white)

A full-stack support ticket management platform built with **ASP.NET Core Web API (.NET 8)**, **Entity Framework Core**, **SQL Server**, and **Angular 18**.

## Key Features

- **Full Ticket Lifecycle**: Create, assign, prioritize, filter, sort, comment, resolve, close, and delete support tickets with automatic ticket numbering (`TKT-1001`, etc.) and an audit history timeline.
- **JWT Authentication & Role-Based Authorization**:
  - Secure token-based auth (`Bearer` JWT) with salted password hashing (`PasswordHasher<User>`).
  - Three roles with server-side & route-guard enforcement:
    - **Admin**: Full access to all tickets, internal notes, dashboard metrics, and user/role management.
    - **Agent**: View and manage all support tickets, assign agents, update statuses/resolutions, and post internal notes.
    - **User**: Submit tickets, track status, comment on their own tickets, and edit/delete their own `Open` tickets.
- **RESTful ASP.NET Core Web API + EF Core**:
  - Clean layered architecture with Controllers, Services, DTOs, Middleware, and Swagger/OpenAPI with built-in JWT Bearer auth.
  - Server-side pagination, search, multi-facet filtering, sorting, and standardized error responses.
- **Responsive Angular 18 Frontend**:
  - Standalone components, functional HTTP interceptor & route guards, reactive forms with cross-field validation.
  - Interactive dashboard reporting with SVG status donut chart, 7-day Created vs. Resolved trend chart, priority/category breakdowns, recent activity table, and personal assigned queue.
  - Mobile-friendly collapsible sidebar layout and toast notifications.

## Project Structure

```text
TicketManagementSystem/
├── TicketManagementSystem.sln
├── docker-compose.yml                  # Optional SQL Server 2022 Express container
├── database/
│   └── schema.sql                      # Standalone SQL Server DDL script
├── backend/
│   └── TicketManagement.API/
│       ├── Controllers/                # Auth, Tickets, Users, Dashboard REST endpoints
│       ├── Data/                       # ApplicationDbContext & DbSeeder
│       ├── DTOs/                       # Request/Response contracts
│       ├── Extensions/                 # ClaimsPrincipal helpers
│       ├── Middleware/                 # Global exception handler
│       ├── Models/                     # Entities & Enums
│       ├── Services/                   # TokenService & TicketService
│       ├── Program.cs                  # DI, JWT, CORS, Swagger, auto-seed
│       └── appsettings.json
└── frontend/
    ├── angular.json
    ├── package.json
    └── src/
        ├── environments/
        ├── styles.scss                 # Responsive design system
        └── app/
            ├── core/                   # Models, Services, Interceptor, Guards
            ├── layout/shell/           # Sidebar & topbar layout
            ├── shared/                 # StatusBadge & Toast components
            └── pages/                  # Login, Register, Dashboard, Tickets, Users, Profile
```

## Prerequisites

Install these tools on your machine:

- **.NET 8 SDK**: `winget install Microsoft.DotNet.SDK.8`
- **Node.js (LTS 20+)**: `winget install OpenJS.NodeJS.LTS`
- **SQL Server** (pick one):
  - SQL Server LocalDB (included with Visual Studio / SQL Server Express)
  - SQL Server Express (`winget install Microsoft.SQLServer.2022.Express`)
  - Or Docker Desktop using the included `docker-compose.yml`

## Getting Started

### 1. Configure SQL Server

By default, `backend/TicketManagement.API/appsettings.json` connects to **LocalDB**:

```json
"DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=TicketManagementDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
```

Alternative connection strings:

- **SQL Server Express**:
  `Server=.\SQLEXPRESS;Database=TicketManagementDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True`
- **Docker SQL Server** (run `docker compose up -d` in the repo root first):
  `Server=localhost,1433;Database=TicketManagementDb;User Id=sa;Password=YourStrong!Password123;TrustServerCertificate=True;MultipleActiveResultSets=True`

> On startup in `Development` mode, the API automatically runs `EnsureCreatedAsync()` and seeds demo users and 8 realistic sample tickets. You can also run `database/schema.sql` manually in SSMS if preferred.

### 2. Run the ASP.NET Core Web API

```powershell
cd backend/TicketManagement.API
dotnet restore
dotnet run
```

- API Base URL: `http://localhost:5000/api`
- Swagger UI: `http://localhost:5000/swagger`

*(Optional: to use EF Core Migrations instead of `EnsureCreatedAsync`, install `dotnet tool install --global dotnet-ef` and run `dotnet ef migrations add InitialCreate && dotnet ef database update`.)*

### 3. Run the Angular Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser.

## Seeded Demo Accounts

| Role  | Email                 | Password    | Capabilities                                         |
|-------|-----------------------|-------------|------------------------------------------------------|
| Admin | `admin@ticketdesk.io` | `Admin@123` | Full system access, user management, internal notes  |
| Agent | `agent@ticketdesk.io` | `Agent@123` | Manage/assign/resolve all tickets, internal notes    |
| Agent | `priya.nair@ticketdesk.io` | `Agent@123` | Manage/assign/resolve all tickets, internal notes |
| User  | `user@ticketdesk.io`  | `User@123`  | Create & track own tickets, public comments          |
| User  | `sofia.morales@ticketdesk.io` | `User@123` | Create & track own tickets, public comments    |

> The Login page includes quick-fill buttons for Admin, Agent, and User for instant testing.

## REST API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new `User` account and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile & counts |
| `PUT` | `/api/auth/me` | Authenticated | Update full name / department |
| `POST` | `/api/auth/change-password` | Authenticated | Change current user password |

### Tickets (`/api/tickets`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/tickets` | Authenticated | List tickets (search, filter, sort, paginate; scoped by role) |
| `GET` | `/api/tickets/export` | Authenticated | Export filtered tickets as UTF-8 CSV (formula-safe) |
| `GET` | `/api/tickets/{id}` | Authenticated | Get ticket detail, comments & history timeline |
| `POST` | `/api/tickets` | Authenticated | Create a new support ticket |
| `PUT` | `/api/tickets/{id}` | Authenticated | Update ticket (staff: full; requester: own Open tickets) |
| `PATCH` | `/api/tickets/{id}/assign` | Admin, Agent | Assign or unassign support agent |
| `PATCH` | `/api/tickets/{id}/status` | Admin, Agent | Update status and resolution notes |
| `DELETE` | `/api/tickets/{id}` | Admin or Owner (`Open`) | Delete ticket |
| `POST` | `/api/tickets/{id}/comments` | Authenticated | Add public reply or staff-only internal note |

### Users (`/api/users`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/users/agents` | Admin, Agent | List active agents/admins for assignment dropdowns |
| `GET` | `/api/users` | Admin | List/search/filter all users |
| `GET` | `/api/users/{id}` | Admin | Get single user |
| `POST` | `/api/users` | Admin | Create user with assigned role |
| `PUT` | `/api/users/{id}` | Admin | Update user name, role, department, or active status |

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/dashboard/summary` | Authenticated | KPIs, status/priority/category charts, 7-day trend, recent tickets, assigned queue |

## Security Note Before Production

Replace `Jwt:Key` in `appsettings.json` with a strong secret stored in environment variables or Azure Key Vault / User Secrets (`dotnet user-secrets set "Jwt:Key" "<your-secret>"`), and enable HTTPS redirection (`app.UseHttpsRedirection()`).
