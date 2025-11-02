# Petrol Station Management System - Setup Guide

## 🎉 What's Been Built

### ✅ Completed (Milestone 0 & Milestone 1 Foundation)

1. **Project Setup**
   - Next.js 14+ with TypeScript and App Router
   - Tailwind CSS + shadcn/ui components
   - All required dependencies installed

2. **Database & Schema**
   - Complete Prisma schema with 20+ models
   - Multi-tenant architecture (organizations → stations)
   - Event-sourced stock ledger
   - All relationships and indexes configured
   - Seed script with demo data

3. **Authentication & Authorization**
   - NextAuth.js with credentials provider
   - Role-based access control (OWNER, MANAGER, OPERATOR, ACCOUNTANT)
   - Session management with JWT
   - Protected routes via middleware

4. **API Endpoints (RESTful)**
   - ✅ Fuel Types (GET, POST, PUT, DELETE)
   - ✅ Storage Tanks (GET, POST, PUT, DELETE)
   - ✅ Tank Calibration Points (GET, POST)
   - ✅ Pumps (GET, POST)
   - ✅ Nozzles (GET, POST)
   - ✅ Fuel Prices (GET, POST with current price resolver)
   - All with RBAC enforcement and station scoping

5. **Utility Functions**
   - API response helpers (success/error formatting)
   - Session management and RBAC helpers
   - Validation schemas (Zod) for all entities
   - Price resolver and stock calculator
   - Pakistan-specific validators (phone, CNIC)
   - Idempotency framework

6. **UI Components**
   - Login page with demo credentials
   - Dashboard layout with sidebar navigation
   - Header with user menu
   - Dashboard home page with stats cards
   - Fuel Types management page (full CRUD)

## 🚀 Quick Start

### 1. Set Up Database

Create a PostgreSQL database and update your `.env` file:

```bash
cp env.template .env
```

Edit `.env` and set your database URL:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/petrol_station?schema=public"
NEXTAUTH_SECRET="your-secret-here-use-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"
```

### 2. Run Migrations and Seed

```bash
npm run db:setup
```

This will:
- Create all database tables
- Seed with demo data (organization, station, users, fuel types, etc.)

### 3. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Login

Use these demo credentials:

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@petrolstation.com | password123 |
| Manager | manager@petrolstation.com | password123 |
| Operator | operator@petrolstation.com | password123 |
| Accountant | accountant@petrolstation.com | password123 |

## 📁 Project Structure

```
petrol-station/
├── prisma/
│   ├── schema.prisma          # Complete database schema
│   └── seed.ts                # Seed script with demo data
├── src/
│   ├── app/
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # NextAuth endpoints
│   │   │   ├── fuel-types/    # Fuel types CRUD
│   │   │   ├── tanks/         # Tanks CRUD + calibration
│   │   │   ├── pumps/         # Pumps CRUD
│   │   │   ├── nozzles/       # Nozzles CRUD
│   │   │   └── fuel-prices/   # Fuel prices CRUD
│   │   ├── auth/
│   │   │   └── login/         # Login page
│   │   ├── dashboard/         # Dashboard pages
│   │   │   ├── layout.tsx     # Dashboard layout
│   │   │   ├── page.tsx       # Dashboard home
│   │   │   └── fuel-types/    # Fuel types management
│   │   ├── layout.tsx         # Root layout with providers
│   │   ├── page.tsx           # Redirects to login
│   │   └── providers.tsx      # React Query + Session providers
│   ├── components/
│   │   ├── dashboard/         # Dashboard components
│   │   │   ├── sidebar.tsx    # Navigation sidebar
│   │   │   └── header.tsx     # Top header with user menu
│   │   └── ui/                # shadcn/ui components
│   ├── lib/
│   │   ├── prisma.ts          # Prisma client
│   │   ├── auth.ts            # NextAuth configuration
│   │   ├── session.ts         # Session & RBAC helpers
│   │   ├── utils.ts           # Utility functions
│   │   ├── validations.ts     # Zod schemas
│   │   ├── api-response.ts    # API response helpers
│   │   ├── idempotency.ts     # Idempotency helpers
│   │   └── price-resolver.ts  # Price & stock helpers
│   ├── types/
│   │   └── next-auth.d.ts     # NextAuth type extensions
│   └── middleware.ts          # Route protection
├── .env                       # Environment variables
├── env.template               # Environment template
├── README.md                  # Project documentation
└── SETUP.md                   # This file
```

## 🔑 Key Features Implemented

### Multi-Tenant Architecture
- Every query is scoped by `organization_id` and `station_id`
- Users can be assigned to specific stations or access all in their org
- Station access validation in all API endpoints

### Event-Sourced Stock
- `stock_ledger` table tracks all inventory movements
- No mutable stock columns
- Current stock computed from ledger entries
- Supports: PURCHASE, SALE, ADJUSTMENT, RECONCILIATION, TRANSFER

### Precision & Data Types
- Money: `Decimal(18,4)` - no floats
- Volumes: `Decimal(18,3)`
- All calculations use Prisma Decimal type

### RBAC (Role-Based Access Control)
- **OWNER**: Full access to everything
- **MANAGER**: Operations + approvals (no user management)
- **OPERATOR**: Daily operations (sales, dips, shifts)
- **ACCOUNTANT**: Read-only access to reports

### Pakistan Context
- Phone validation: `03XXXXXXXXX`
- CNIC validation: `XXXXX-XXXXXXX-X`
- Timezone: Asia/Karachi (PKT)
- Currency formatting: PKR

## 📋 Next Steps (Milestone 1 Continuation)

### Immediate Tasks
1. **Create Tanks Management UI** - Add/edit tanks with calibration import
2. **Create Pumps & Nozzles UI** - Equipment setup interface
3. **Create Fuel Prices UI** - Price management with history
4. **Add Suppliers Management** - Supplier CRUD

### Milestone 2 (Shifts & Manual Readings)
- Shift open/close functionality
- Nozzle meter snapshots
- Daily dip readings with variance calculation

### Milestone 3 (Sales)
- Sales transaction entry
- Stock ledger integration
- Idempotency enforcement
- Receipt generation

### Milestone 4 (Purchases & Reconciliation)
- Purchase workflow (DRAFT → RECEIVED → APPROVED)
- Capacity validation
- Reconciliation with adjustments

## 🧪 Testing the System

### Test Fuel Types
1. Login as Owner or Manager
2. Navigate to "Fuel Types"
3. You'll see 3 pre-seeded fuel types (Petrol, Diesel, HOBC)
4. Try creating a new fuel type
5. Edit and delete operations

### API Testing (with curl)

```bash
# Login to get session cookie
curl -X POST http://localhost:3000/api/auth/callback/credentials \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@petrolstation.com","password":"password123"}'

# Get fuel types
curl http://localhost:3000/api/fuel-types \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN"

# Create fuel type
curl -X POST http://localhost:3000/api/fuel-types \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN" \
  -d '{"name":"Super Petrol","code":"SPL","unit":"LITER"}'
```

## 🔒 Security Features

- bcrypt password hashing (12 rounds)
- JWT session tokens
- CSRF protection
- Rate limiting ready (implement in production)
- Station-scoped queries (prevents data leaks)
- Audit logging framework ready

## 📊 Database Commands

```bash
# Generate Prisma Client
npm run prisma:generate

# Create migration
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Open Prisma Studio (database GUI)
npm run prisma:studio

# Full setup (migrate + seed)
npm run db:setup
```

## 🐛 Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check DATABASE_URL in `.env`
- Verify database exists

### Authentication Issues
- Clear browser cookies
- Check NEXTAUTH_SECRET is set
- Verify NEXTAUTH_URL matches your domain

### Build Errors
- Run `npm install` to ensure all dependencies
- Delete `.next` folder and rebuild
- Check Node.js version (18+)

## 📚 Documentation

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [NextAuth.js Docs](https://next-auth.js.org)
- [shadcn/ui Docs](https://ui.shadcn.com)
- [TanStack Query Docs](https://tanstack.com/query)

## 🎯 Success Criteria

✅ Login works with demo credentials
✅ Dashboard loads with navigation
✅ Fuel Types CRUD fully functional
✅ API endpoints return proper responses
✅ RBAC enforced (try logging in as different roles)
✅ Database seeded with demo data

## 🚧 Work in Progress

The foundation is solid. Continue building:
- Tanks UI with calibration CSV import
- Pumps & Nozzles UI
- Fuel Prices UI
- Then move to operational features (Shifts, Sales, Purchases)

---

**Built with ❤️ for Pakistan's petrol station industry**
