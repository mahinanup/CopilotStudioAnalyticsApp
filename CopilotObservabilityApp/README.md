# Copilot Studio Observability Platform

A full-stack observability dashboard that connects to **Microsoft Copilot Studio** backend tables in Dataverse — including Bots, Conversation Transcripts, AI Models, AI Events, Bot Components, and AI Plugin Operations — and presents them in an interactive reporting dashboard.

![.NET](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?logo=vite)

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
- [Configuration & Authentication](#configuration--authentication)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Dashboard Details](#dashboard-details)
- [Security Considerations](#security-considerations)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

This platform provides real-time visibility into your Microsoft Copilot Studio environment by querying the **Dataverse Web API** (v9.2) and surfacing data through a modern React dashboard. It is designed as a reusable tool where credentials are provided via the UI (stored in browser `sessionStorage` — never persisted to disk or server).

### Key Use Cases

- **Monitor bot activity**: See how many bots are deployed, their statuses, and when they were created.
- **Analyze conversations**: View conversation transcripts, identify which bots are most active, and track conversation trends over time.
- **Track AI resources**: Monitor AI models, AI events, bot components, and AI plugin operations across your Copilot Studio environment.
- **Operational dashboards**: At-a-glance summary cards, 30-day conversation trend charts, and top-10 bot activity bar charts.

---

## Architecture

```
┌──────────────────────┐       HTTPS        ┌─────────────────────────────┐
│                      │  ◄──────────────►  │                             │
│   React Frontend     │                    │  Dataverse Web API (v9.2)   │
│   (Vite + TS)        │                    │  org*.api.crm.dynamics.com  │
│   Port: 5173         │                    │                             │
│                      │                    └─────────────────────────────┘
└──────────┬───────────┘                                ▲
           │ HTTP (API calls)                           │ OAuth 2.0
           │ X-Dataverse-* headers                      │ Client Credentials
           ▼                                            │
┌──────────────────────┐                                │
│                      │  ──────────────────────────────┘
│   .NET Backend API   │
│   Port: 5208         │
│                      │
│  - MSAL Auth         │
│  - Dataverse Queries │
│  - Data Aggregation  │
└──────────────────────┘
```

**Data Flow:**
1. User enters Dataverse credentials (Environment URL, Tenant ID, Client ID, Client Secret) in the frontend Connection page.
2. Credentials are stored in browser `sessionStorage` and sent as HTTP headers with every API request.
3. The .NET backend receives the credentials, acquires an OAuth 2.0 access token via MSAL (client credentials flow), queries the Dataverse Web API, and returns parsed JSON.
4. The frontend renders the data in tables, charts, and summary cards.

---

## Features

| Feature | Description |
|---|---|
| **Dashboard** | Summary cards (total counts), 30-day conversation trend line chart, top-10 bot activity bar chart |
| **Bots** | List all Copilot Studio bots with name, schema, language, status, and timestamps |
| **Conversations** | Browse conversation transcripts with bot name, channel, start time, and creation date |
| **Bot Components** | View bot components (topics, dialogs, etc.) with type, description, and metadata |
| **AI Plugin Operations** | List AI plugin operations with plugin name (via OData annotations) |
| **AI Events** | Track AI events with associated bot and plugin information |
| **AI Models** | View registered AI models with creation context and status |
| **Session-Based Auth** | Credentials entered via UI, stored in `sessionStorage`, never sent to any server-side storage |
| **Connection Guard** | All pages require an active connection; unauthorized access redirects to the Connection page |
| **Error Resilience** | Dashboard gracefully handles missing Dataverse tables (e.g., `aievents` returns 404 → shows 0) |
| **Optimized Queries** | Dashboard uses `$count=true&$top=1` for count-only tables and single token acquisition for all parallel queries |

---

## Prerequisites

- **[.NET 10 SDK](https://dotnet.microsoft.com/download)** (or later)
- **[Node.js 20+](https://nodejs.org/)** with npm
- **Microsoft Entra ID (Azure AD) App Registration** with:
  - Application (client) ID
  - Client secret
  - API permissions: `Dataverse` → `user_impersonation` (Application type) or appropriate Dataverse application user configuration
- **Dataverse Environment URL** (e.g., `https://org9fb7b582.api.crm.dynamics.com`)

### Azure AD App Registration Setup

1. Go to [Azure Portal](https://portal.azure.com) → **Microsoft Entra ID** → **App registrations** → **New registration**.
2. Name: `Copilot Observability App` (or any name).
3. Supported account types: **Single tenant**.
4. Register, then go to **Certificates & secrets** → **New client secret** → copy the value.
5. Go to **API permissions** → **Add a permission** → **Dynamics CRM** → **Application permissions** → `user_impersonation`.
6. **Grant admin consent** for your organization.
7. In your **Power Platform Admin Center**, create an **Application User** with the App Registration's Client ID and assign a **Security Role** with read access to the required tables (bots, conversationtranscripts, botcomponents, aipluginoperations, aievents, msdyn_aimodels).

---

## Getting Started

### Backend Setup

```bash
cd CopilotObservabilityApp/backend

# Restore dependencies
dotnet restore

# Run the API (default: http://localhost:5208)
dotnet run
```

The backend will start on **http://localhost:5208**. API documentation is available at `/openapi/v1.json` in development mode.

### Frontend Setup

```bash
cd CopilotObservabilityApp/frontend

# Install dependencies
npm install

# Start development server (default: http://localhost:5173)
npm run dev
```

Open **http://localhost:5173** in your browser. You'll be redirected to the **Connection** page to enter your Dataverse credentials.

### Running Both Together

Open two terminal windows:

```bash
# Terminal 1 - Backend
cd CopilotObservabilityApp/backend && dotnet run

# Terminal 2 - Frontend
cd CopilotObservabilityApp/frontend && npm run dev
```

---

## Configuration & Authentication

### Frontend Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5208/api` | Backend API base URL |

Set in `frontend/.env` or `frontend/.env.local` (gitignored).

### How Authentication Works

1. **No server-side credential storage.** The backend is stateless with respect to credentials.
2. The frontend sends four custom headers with every API request:

   | Header | Description |
   |---|---|
   | `X-Dataverse-Url` | Dataverse environment URL |
   | `X-Dataverse-TenantId` | Azure AD tenant ID |
   | `X-Dataverse-ClientId` | App registration client ID |
   | `X-Dataverse-ClientSecret` | App registration client secret |

3. The backend uses **MSAL (Microsoft.Identity.Client)** to acquire an access token via the **client credentials grant** (`/.default` scope) and calls the Dataverse Web API with a Bearer token.
4. Credentials live only in the browser's `sessionStorage` — they are cleared when the tab/window is closed.

### CORS Configuration

The backend allows requests from:
- `http://localhost:5173` (Vite dev server)
- `http://localhost:3000` (alternate dev port)

Update `Program.cs` to add production origins as needed.

---

## Project Structure

```
CopilotObservabilityApp/
├── .gitignore
├── README.md
│
├── backend/                          # .NET 10 Web API
│   ├── CopilotObservability.Api.csproj
│   ├── Program.cs                    # App startup, DI, CORS, middleware
│   ├── appsettings.json
│   │
│   ├── Configuration/
│   │   └── DataverseSettings.cs      # Credential model (URL, TenantId, ClientId, Secret)
│   │
│   ├── Controllers/
│   │   ├── DataverseControllerBase.cs  # Base class: extracts creds from headers
│   │   ├── DashboardController.cs      # GET /api/dashboard/summary
│   │   ├── BotsController.cs           # GET /api/bots
│   │   ├── ConversationsController.cs  # GET /api/conversations
│   │   ├── BotComponentsController.cs  # GET /api/botcomponents
│   │   ├── AiPluginOperationsController.cs  # GET /api/aipluginoperations
│   │   ├── AiEventsController.cs       # GET /api/aievents
│   │   └── AiModelsController.cs       # GET /api/aimodels
│   │
│   ├── Models/
│   │   ├── Bot.cs
│   │   ├── ConversationTranscript.cs
│   │   ├── BotComponent.cs
│   │   ├── AiPluginOperation.cs
│   │   ├── AiEvent.cs
│   │   ├── AiModel.cs
│   │   └── DashboardSummary.cs         # Summary + ConversationTrend + BotConversationCount
│   │
│   ├── Services/
│   │   └── DataverseService.cs         # Core: MSAL auth, Dataverse OData queries, parsing
│   │
│   └── Properties/
│       └── launchSettings.json
│
└── frontend/                          # React 19 + TypeScript + Vite
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── .env                           # VITE_API_URL
    │
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    │
    └── src/
        ├── main.tsx                   # React entry point
        ├── App.tsx                    # Router, layout, connection guard
        ├── App.css                    # Global styles
        ├── index.css
        ├── api.ts                     # API client with auth headers
        ├── types.ts                   # TypeScript interfaces
        ├── connectionStore.ts         # sessionStorage credential manager
        │
        ├── components/
        │   ├── Sidebar.tsx            # Navigation sidebar
        │   ├── DataTable.tsx          # Reusable data table component
        │   └── StatCard.tsx           # Dashboard stat card
        │
        └── pages/
            ├── ConnectionPage.tsx     # Credential input form
            ├── DashboardPage.tsx      # Summary cards + charts
            ├── BotsPage.tsx
            ├── ConversationsPage.tsx
            ├── BotComponentsPage.tsx
            ├── AiPluginsPage.tsx
            ├── AiEventsPage.tsx
            └── AiModelsPage.tsx
```

---

## API Endpoints

All endpoints require `X-Dataverse-*` headers.

| Method | Endpoint | Description | Query Params |
|---|---|---|---|
| `GET` | `/api/dashboard/summary` | Aggregated dashboard data: counts, trends, bot activity | — |
| `GET` | `/api/bots` | List bots | `top` (default: 50) |
| `GET` | `/api/conversations` | List conversation transcripts | `top` (default: 100), `botId` |
| `GET` | `/api/botcomponents` | List bot components | `top` (default: 100), `botId` |
| `GET` | `/api/aipluginoperations` | List AI plugin operations | `top` (default: 100) |
| `GET` | `/api/aievents` | List AI events | `top` (default: 100), `botId` |
| `GET` | `/api/aimodels` | List AI models | `top` (default: 50) |

### Dashboard Summary Response

```json
{
  "totalBots": 5,
  "totalConversations": 1247,
  "totalAiModels": 12,
  "totalAiEvents": 0,
  "totalBotComponents": 89,
  "totalAiPluginOperations": 34,
  "conversationTrends": [
    { "date": "2026-04-01", "count": 42 },
    { "date": "2026-04-02", "count": 38 }
  ],
  "botConversationCounts": [
    { "botName": "Customer Support Bot", "count": 523 },
    { "botName": "HR Assistant", "count": 310 }
  ]
}
```

---

## Dashboard Details

### Summary Cards
Six metric cards displaying total counts for: Bots, Conversations, AI Models, AI Events, Bot Components, and AI Plugin Operations.

### Conversation Trends Chart
A **line chart** (Recharts) showing the number of conversations created per day over the last 30 days.

### Bot Activity Chart
A **bar chart** showing the top 10 bots by conversation count.

### Performance Optimizations
- **Single token acquisition**: One MSAL token is obtained and reused across all 6 parallel Dataverse queries.
- **Count-only queries**: For tables where only the total count is needed (bots, models, events, components, plugins), the dashboard uses `$count=true&$top=1&$select=<primarykey>` — fetching just 1 record instead of thousands.
- **Parallel execution**: All 6 Dataverse queries run concurrently via `Task.WhenAll`.
- **Error resilience**: Missing tables (404) are caught and return 0 instead of crashing the entire dashboard.

---

## Security Considerations

- **Credentials are never stored on the server.** They are passed as HTTP headers per-request and used only to acquire a short-lived OAuth token.
- **`sessionStorage` scoping**: Credentials are automatically cleared when the browser tab/window is closed.
- **Client secret in transit**: In production, ensure the backend runs over HTTPS to protect credentials in transit.
- **CORS restrictions**: Only explicitly allowed origins can call the API.
- **No credential logging**: The backend does not log credential values.

### Production Recommendations

1. **Deploy behind HTTPS** (TLS termination via reverse proxy or cloud provider).
2. **Restrict CORS origins** to your actual production domain.
3. **Consider Azure Key Vault** integration for credential management in production deployments.
4. **Add rate limiting** to prevent abuse of Dataverse API quota.
5. **Implement application-level authentication** (e.g., Azure AD for frontend users) if exposing beyond local development.

---

## Troubleshooting

| Problem | Cause | Solution |
|---|---|---|
| Dashboard shows 0 for some counts | Table doesn't exist in your Dataverse environment (404) | Expected behavior — the platform gracefully handles missing tables |
| `401 Unauthorized` from Dataverse | Invalid credentials or expired client secret | Re-enter credentials on the Connection page; verify App Registration |
| `403 Forbidden` from Dataverse | Application user lacks required security role | Assign a security role with read permissions to the relevant tables |
| CORS error in browser | Backend not running or wrong port | Ensure backend is running on port 5208; check `VITE_API_URL` in `.env` |
| Conversations missing bot name | OData annotations not returned | The app fetches without `$select` to get `FormattedValue` annotations for lookup fields |
| Slow dashboard load | Large data volume | Dashboard is optimized with count-only queries; further optimization may require server-side caching |

---

## Dataverse Tables Used

| Table (Logical Name) | API Entity Set | Description |
|---|---|---|
| `bot` | `bots` | Copilot Studio bots |
| `conversationtranscript` | `conversationtranscripts` | Conversation transcripts with bot associations |
| `botcomponent` | `botcomponents` | Bot components (topics, dialogs, triggers) |
| `aipluginoperation` | `aipluginoperations` | AI plugin operations |
| `aievent` | `aievents` | AI events |
| `msdyn_aimodel` | `msdyn_aimodels` | AI models |

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Backend Runtime | .NET | 10.0 |
| Auth Library | Microsoft.Identity.Client (MSAL) | 4.83.3 |
| Frontend Framework | React | 19.x |
| Language | TypeScript | 6.0 |
| Build Tool | Vite | 8.x |
| Charts | Recharts | 3.8 |
| Routing | React Router DOM | 7.x |
| Icons | Lucide React | 1.8 |

---

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/my-feature`.
3. Commit your changes: `git commit -m "Add my feature"`.
4. Push to the branch: `git push origin feature/my-feature`.
5. Open a Pull Request.

---

## License

This project is provided as-is for internal use. See your organization's licensing policies for distribution guidelines.
