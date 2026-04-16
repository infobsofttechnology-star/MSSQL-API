# MSSQL API Platform

<div align="center">

![MSSQL API Platform](https://img.shields.io/badge/MSSQL-API%20Platform-10B981?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**A free, open-source DreamFactory alternative built exclusively for MSSQL Server.**
Connect to any MSSQL database, browse its schema, and instantly get full CRUD REST APIs — no paid plugins required.

[Features](#-features) · [Quick Start](#-quick-start) · [API Documentation](#-api-documentation) · [Project Structure](#-project-structure) · [License](#-license)

</div>

---

## Why MSSQL API Platform?

DreamFactory charges for MSSQL Server support. This project delivers the same core functionality — **auto-generated REST APIs from your database tables** — but **100% free and open-source**, built specifically and only for MSSQL Server.

## ✨ Features

### Core API Engine
- **MSSQL Connection Management** — Add, edit, test, and delete database connections with encryption support and password preservation
- **Schema Browser** — Browse tables, views, and columns with data types, constraints, key information, and multi-schema support
- **Auto-Generated CRUD APIs** — Instant REST endpoints (GET, POST, PUT, PATCH, DELETE) for every table in your database with pagination, filtering, sorting, and search
- **Interactive API Tester** — Built-in request builder with response viewer, pagination controls, request history, and schema-aware URLs
- **API Endpoints Documentation** — Interactive docs with method-colored badges, copy-to-clipboard, accordion expand, and OpenAPI export
- **API Key Management** — Create, show/hide, copy, and delete API keys for secure external access
- **SQL Query Editor** — Execute SELECT, EXEC, and CTE queries with results table, JSON export, and Ctrl+Enter shortcut

### Data & Analytics
- **Data Explorer** — Browse table data with pagination, sortable columns, search/filter, NULL handling, and CSV export
- **Dashboard Analytics** — CSS-based bar charts showing API usage statistics (methods, top tables, daily trends)
- **Request Log / Audit Trail** — Full request logging with method/table/date filters, stats summary cards, and clear all
- **Real Activity Feed** — Live activity feed from request logs with method badges, status codes, timing, and relative timestamps

### Management & Security
- **Connection Health Status** — Real-time health monitoring with green/red/gray sidebar indicators and 30s polling interval
- **Rate Limits** — Configure API rate limiting rules per endpoint pattern with enable/disable toggle
- **Backup & Restore** — Export/import connection configurations as JSON backup files with masked passwords
- **OpenAPI Export** — Download OpenAPI 3.0 specification for any connection's auto-generated API

### UI & UX
- **Dashboard** — Overview with connection stats, quick actions, Getting Started checklist, How It Works guide, and live activity feed
- **Code Snippets** — Generate ready-to-use code in cURL, JavaScript (fetch), Python (requests), and C# (HttpClient)
- **Command Palette** — Quick navigation with Ctrl+K keyboard shortcut
- **Dark Mode** — Smooth animated theme toggle with proper contrast in both modes
- **Responsive Design** — Mobile-friendly with animated collapsible sidebar
- **Polished UI** — 45+ CSS utility classes including page transitions, grain texture, mesh hero, animated gradients, card hover effects, custom scrollbar, shimmer effects, and more

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui |
| State | Zustand |
| Config DB | Prisma ORM (SQLite) |
| MSSQL Driver | mssql (tedious) |
| Theming | next-themes |
| Animations | Framer Motion + Custom CSS |
| Icons | Lucide React |

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ or **Bun** 1.0+
- A running **MSSQL Server** instance (SQL Server 2012+)
- MSSQL credentials (host, port, database, username, password)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/mssql-api-platform.git
cd mssql-api-platform

# Install dependencies
npm install
# or: bun install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your database URL (for app config storage)

# Initialize the config database
npx prisma db push

# Generate Prisma client
npx prisma generate

# Start development server
npm run dev
# or: bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

Create a `.env.local` file:

```env
# Database URL for the app's config storage (SQLite)
# This stores your MSSQL connection configs and API keys — NOT your actual MSSQL data
DATABASE_URL="file:./dev.db"
```

> The app uses SQLite internally to store connection configurations and API keys. Your actual MSSQL data stays in your SQL Server.

## 📖 Usage

### 1. Add a MSSQL Connection

Navigate to **Connections** in the sidebar and click **Add Connection**. Fill in:

- **Name**: A label for this connection (e.g., "Production DB")
- **Host**: MSSQL server hostname/IP
- **Port**: Usually `1433`
- **Database**: Database name to connect to
- **Username** & **Password**: SQL Server credentials
- **Encrypt**: Toggle SSL/TLS encryption

Click **Test Connection** to verify, then **Save**.

### 2. Browse Schema

Go to **Schema Browser** to see all tables and views. Click any table to view its columns, data types, nullable flags, primary keys, foreign keys, and identity columns.

### 3. Use the Auto-Generated API

Every table in your MSSQL database automatically gets these REST endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/crud/{connectionId}/{table}` | List records (paginated) |
| `GET` | `/api/crud/{connectionId}/{table}?id=1` | Get single record |
| `POST` | `/api/crud/{connectionId}/{table}` | Create a new record |
| `PUT` | `/api/crud/{connectionId}/{table}` | Update a record |
| `PATCH` | `/api/crud/{connectionId}/{table}` | Partial update |
| `DELETE` | `/api/crud/{connectionId}/{table}?id=1` | Delete a record |

You can also use the built-in **API Tester** to interact with these endpoints directly from the UI.

### 4. Generate Code Snippets

Use the **Code Snippets** view to generate ready-to-use code for any API endpoint in cURL, JavaScript, Python, or C#.

### 5. Export API Documentation

From the **API Endpoints** view, click **Download OpenAPI Spec** to get a complete OpenAPI 3.0 specification for your API.

## 📚 API Documentation

### CRUD Endpoints

#### List Records

```
GET /api/crud/:connectionId/:table
```

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `pageSize` | number | 100 | Records per page (max 1000) |
| `orderBy` | string | `id` | Column to sort by |
| `orderDir` | string | `ASC` | Sort direction (`ASC` or `DESC`) |
| `filter_{column}` | string | — | Filter column by LIKE match |
| `search` | string | — | Search across all text columns |
| `fields` | string | `*` | Comma-separated columns to select |
| `schema` | string | `dbo` | Database schema name |
| `id` | string | — | Get single record by ID |

**Response:**

```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "Example", "createdAt": "2025-01-01T00:00:00Z" }
  ],
  "count": 150
}
```

#### Create Record

```
POST /api/crud/:connectionId/:table
Content-Type: application/json
```

**Body:**

```json
{
  "name": "New Record",
  "email": "user@example.com"
}
```

**Response** (201 Created):

```json
{
  "success": true,
  "data": { "id": 151, "name": "New Record", "email": "user@example.com" }
}
```

#### Update Record

```
PUT /api/crud/:connectionId/:table
Content-Type: application/json
```

**Body:**

```json
{
  "id": 1,
  "name": "Updated Name"
}
```

#### Delete Record

```
DELETE /api/crud/:connectionId/:table?id=1
```

### SQL Query Endpoint

```
POST /api/query/:connectionId
Content-Type: application/json
```

**Body:**

```json
{
  "query": "SELECT TOP 10 * FROM Users WHERE Active = 1"
}
```

> Only `SELECT`, `EXEC`, and CTE (`WITH`) queries are allowed for security.

### Schema Endpoint

```
GET /api/schema/:connectionId
```

Returns all tables, views, and their column definitions.

### Management Endpoints

#### Connections

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/connections` | List all connections |
| `POST` | `/api/connections` | Create a new connection |
| `PUT` | `/api/connections/:id` | Update a connection |
| `DELETE` | `/api/connections/:id` | Delete a connection |
| `POST` | `/api/connections/:id/test` | Test a connection |
| `GET` | `/api/connections/health` | Health status of all connections |
| `GET` | `/api/connections/backup` | Export connections as JSON |
| `POST` | `/api/connections/export` | Import connections from JSON |

#### API Keys

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/keys` | List all API keys |
| `POST` | `/api/keys` | Create a new API key |
| `DELETE` | `/api/keys/:id` | Delete an API key |

#### Request Logs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/logs` | List request logs (with filters) |
| `POST` | `/api/logs` | Create a log entry |
| `DELETE` | `/api/logs` | Clear all logs |
| `GET` | `/api/logs/stats` | Aggregated log statistics |

#### Rate Limits

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/rate-limits` | List rate limit rules |
| `POST` | `/api/rate-limits` | Create a rate limit rule |
| `PUT` | `/api/rate-limits/:id` | Update a rate limit rule |
| `DELETE` | `/api/rate-limits/:id` | Delete a rate limit rule |

#### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/export/openapi?connectionId=xxx` | Download OpenAPI 3.0 spec |

## 📁 Project Structure

```
mssql-api-platform/
├── prisma/
│   └── schema.prisma              # App config DB schema (SQLite)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── activity/          # Recent activity API
│   │   │   ├── connections/       # Connection CRUD, test, health, backup, export
│   │   │   ├── crud/              # Dynamic MSSQL CRUD endpoints
│   │   │   ├── export/            # OpenAPI spec export
│   │   │   ├── keys/              # API key management
│   │   │   ├── logs/              # Request logging & stats
│   │   │   ├── query/             # SQL query execution
│   │   │   ├── rate-limits/       # Rate limit rules
│   │   │   ├── schema/            # Schema introspection
│   │   │   └── webhooks/          # Webhook management
│   │   ├── globals.css            # Global styles, 45+ CSS utilities, animations
│   │   ├── layout.tsx             # Root layout with ThemeProvider
│   │   └── page.tsx               # Main SPA page with sidebar navigation
│   ├── components/
│   │   ├── mssql-api/
│   │   │   ├── dashboard.tsx      # Dashboard with stats, analytics, activity feed
│   │   │   ├── connections.tsx    # Connection management UI
│   │   │   ├── schema-browser.tsx # Schema browsing UI
│   │   │   ├── api-endpoints.tsx  # API documentation viewer
│   │   │   ├── api-tester.tsx     # Interactive API tester
│   │   │   ├── api-keys.tsx       # API key management UI
│   │   │   ├── sql-query.tsx      # SQL query editor
│   │   │   ├── data-explorer.tsx  # Data table viewer with CSV export
│   │   │   ├── code-snippets.tsx  # Multi-language code generator
│   │   │   ├── request-log.tsx    # Request log viewer
│   │   │   ├── rate-limits.tsx    # Rate limit configuration UI
│   │   │   ├── backup.tsx         # Backup & restore UI
│   │   │   ├── settings.tsx       # Application settings
│   │   │   ├── webhooks.tsx       # Webhook management UI
│   │   │   ├── command-palette.tsx# Quick navigation (Ctrl+K)
│   │   │   └── store.ts           # Zustand state management
│   │   └── ui/                    # shadcn/ui components
│   ├── lib/
│   │   ├── db.ts                  # Prisma client
│   │   ├── mssql.ts               # MSSQL connection & CRUD engine
│   │   ├── crud.ts                # Core CRUD logic
│   │   └── utils.ts               # Utility functions
│   └── hooks/
├── .env.example
├── LICENSE
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.ts
```

## 🔒 Security Considerations

- **Connection credentials** are stored in the local SQLite config database
- **SQL injection protection** via parameterized queries in all CRUD operations
- **Read-only SQL editor** — only SELECT, EXEC, and CTE queries are permitted
- **API keys** provide a basic layer of access control (extensible with middleware)
- **Backup files** mask passwords by default
- In production, use environment variables and a proper secrets manager for MSSQL credentials

## ✅ Roadmap

- [x] MSSQL Connection Management
- [x] Schema Browser with multi-schema support
- [x] Auto-Generated CRUD APIs
- [x] Interactive API Tester
- [x] API Endpoints Documentation
- [x] API Key Management
- [x] SQL Query Editor
- [x] Dashboard with stats and analytics
- [x] Request/response logging with audit trail
- [x] Connection Health Status monitoring
- [x] OpenAPI/Swagger specification export
- [x] Data Explorer with CSV export
- [x] Code Snippets generator
- [x] Rate limiting per endpoint
- [x] Backup & Restore connection configs
- [x] Command Palette (Ctrl+K)
- [x] Dark Mode
- [x] Responsive Design
- [ ] API authentication middleware (verify API key on CRUD routes)
- [ ] Bulk operations (batch create/update/delete)
- [ ] WebSocket real-time notifications
- [ ] User authentication and multi-user support
- [ ] Stored procedure execution UI
- [ ] Data import from CSV/Excel
- [ ] Webhook notifications on data changes

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Built with Next.js, TypeScript, and Tailwind CSS**
Free & Open Source MSSQL API Platform — 20 Features & Growing

</div>
