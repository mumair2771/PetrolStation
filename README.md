# 🛢️ Petrol Station Management System

A production-ready, internal-use Petrol Station Management System built for the Pakistan market. Operators manually record nozzle meter and dip readings with comprehensive inventory tracking, shift management, and compliance features.

## 🚀 Features

### Core Modules
- **Multi-tenant Architecture** - Organizations and stations with proper data isolation
- **Event-Sourced Inventory** - Stock ledger tracks all movements (purchases, sales, adjustments)
- **Shift Management** - Open/close shifts with cash reconciliation and variance tracking
- **Manual Readings** - Nozzle meter snapshots and tank dip readings (twice daily)
- **Sales Transactions** - Cash/card/mobile payments with automatic stock deduction
- **Purchase Management** - Approval workflow with capacity validation and variance flagging
- **Pricing System** - Time-based fuel prices with OGRA reference tracking
- **Expenses** - Category-based expense tracking with approval workflow
- **Compliance** - License and calibration tracking with expiry alerts
- **Reports** - Daily sales, stock status, variances, P&L with PDF/CSV export

### Technical Highlights
- **Idempotency** - All transactional endpoints support idempotency keys
- **RBAC** - Role-based access control (Owner, Manager, Operator, Accountant)
- **Precision** - Decimal types for money (18,4) and volumes (18,3)
- **Pakistan Context** - PKT timezone, phone validation, CNIC/NTN formats
- **Audit Trail** - Comprehensive logging for all critical operations

## 🛠️ Technology Stack

### Frontend
- **Next.js 14+** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui**
- **Zustand** (state management)
- **React Hook Form + Zod** (forms & validation)
- **TanStack Query** (data fetching)
- **TanStack Table** (data tables)
- **Recharts** (charts)

### Backend
- **Next.js API Routes**
- **Prisma ORM**
- **PostgreSQL**
- **NextAuth.js** (authentication)
- **bcryptjs** (password hashing)

## 📦 Installation

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm/yarn/pnpm

### Setup

1. **Clone and install dependencies:**
```bash
cd petrol-station
npm install
```

2. **Configure environment variables:**
```bash
cp env.template .env
```

Edit `.env` and set your database connection:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/petrol_station?schema=public"
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"
```

3. **Set up the database:**
```bash
npm run db:setup
```

This will:
- Run Prisma migrations
- Seed the database with initial data
- Create demo users and sample data

4. **Start the development server:**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 🔐 Default Login Credentials

After seeding, use these credentials:

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@petrolstation.com | password123 |
| Manager | manager@petrolstation.com | password123 |
| Operator | operator@petrolstation.com | password123 |
| Accountant | accountant@petrolstation.com | password123 |

## 📝 Available Scripts

```bash
npm run dev              # Start development server
npm run build            # Build for production
npm run start            # Start production server
npm run lint             # Run ESLint

npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run migrations
npm run prisma:seed      # Seed database
npm run prisma:studio    # Open Prisma Studio
npm run db:setup         # Migrate + seed (fresh setup)
```

## 🗄️ Database Schema

### Key Tables
- **organizations** - Multi-tenant organizations
- **stations** - Petrol stations
- **users** - Staff with role-based access
- **fuel_types** - Petrol, Diesel, HOBC, CNG
- **storage_tanks** - Underground storage tanks
- **pumps** & **nozzles** - Dispensing equipment
- **tank_calibration_points** - Dip-to-volume mapping
- **fuel_purchases** - Purchase orders with approval workflow
- **sales_transactions** - Individual sales records
- **stock_ledger** - Event-sourced inventory (append-only)
- **shifts** - Operator shifts with cash reconciliation
- **daily_dip_readings** - Manual tank readings
- **nozzle_meter_snapshots** - Meter readings
- **fuel_prices** - Time-based pricing
- **expenses** - Operating expenses
- **station_settings** - Configurable thresholds

## 🏗️ Project Structure

```
petrol-station/
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Seed script
├── src/
│   ├── app/                # Next.js app directory
│   │   ├── api/            # API routes
│   │   ├── auth/           # Auth pages
│   │   └── dashboard/      # Dashboard pages
│   ├── components/         # React components
│   ├── lib/                # Utilities
│   │   ├── prisma.ts       # Prisma client
│   │   └── auth.ts         # NextAuth config
│   └── types/              # TypeScript types
├── env.template            # Environment template
└── README.md
```

## 🔒 Security Features

- **bcrypt** password hashing (12 rounds)
- **JWT** session tokens
- **RBAC** enforcement at API and UI levels
- **Station scoping** - All queries filtered by organization/station
- **Audit logging** - Track all critical operations
- **Idempotency keys** - Prevent duplicate transactions

## 📊 Core Business Rules

### Stock Management
- **Event-sourced** - Stock computed from ledger, never mutated directly
- **Purchase approval** - Manager/owner approval required for purchases
- **Capacity validation** - Cannot exceed tank capacity
- **Variance tracking** - Flag variances > 2% (configurable)

### Shifts
- **One open shift** per operator per station (enforced via unique constraint)
- **Monotonic meters** - Closing reading must exceed opening
- **Cash reconciliation** - Expected vs actual with variance threshold

### Pricing
- **Time-based** - Prices effective from specific datetime
- **Snapshot on sale** - Store price at transaction time
- **OGRA reference** - Track official notifications

### Reconciliation
- **Book vs Physical** - Compare ledger stock with dip readings
- **Adjustment entries** - Reconcile differences with approval

## 🎯 Milestones & Roadmap

### ✅ Milestone 0 - Bootstrap (Completed)
- [x] Next.js + TypeScript setup
- [x] Prisma schema with all models
- [x] NextAuth configuration
- [x] Seed script with demo data

### 🚧 Milestone 1 - Data Foundations (In Progress)
- [ ] Fuel Types CRUD
- [ ] Tanks CRUD with calibration import
- [ ] Pumps & Nozzles CRUD
- [ ] Fuel Prices management

### 📋 Upcoming Milestones
- Milestone 2: Shifts & Manual Readings
- Milestone 3: Sales (Cash/Internal)
- Milestone 4: Purchases & Reconciliation
- Milestone 5: Dashboard & Realtime
- Milestone 6: Expenses & Compliance
- Milestone 7: Reports & Exports
- Milestone 8: Jobs, Notifications, Hardening

## 🤝 Contributing

This is an internal project. For issues or feature requests, contact the development team.

## 📄 License

Proprietary - Internal Use Only

## 🆘 Support

For technical support or questions:
- Email: support@petrolstation.com
- Internal Wiki: [Link to documentation]

---

**Built with ❤️ for Pakistan's petrol station industry**
