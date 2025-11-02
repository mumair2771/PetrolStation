# Demo Instructions - Petrol Station Management System

## 🚀 Quick Start

### 1. Login Credentials

Use any of these accounts to log in:

**Owner Account (Full Access):**
- Email: `owner@petrolstation.com`
- Password: `password123`

**Manager Account:**
- Email: `manager@petrolstation.com`
- Password: `password123`

**Operator Account:**
- Email: `operator@petrolstation.com`
- Password: `password123`

**Accountant Account:**
- Email: `accountant@petrolstation.com`
- Password: `password123`

### 2. Access the Application

1. Open your browser and go to: **http://localhost:3000**
2. You'll be redirected to the login page
3. Enter one of the credentials above
4. Click "Sign In"

---

## 📊 Demo Data Overview

### Organization & Station
- **Organization:** Demo Petrol Station Group
- **Station:** Main Station - Karachi
- **Address:** Shahrah-e-Faisal, Karachi, Pakistan

### Fuel Types & Prices
- **Petrol:** Rs 289.50 per liter
- **Diesel:** Rs 305.24 per liter
- **HOBC:** Rs 295.75 per liter

### Equipment
- **2 Pumps:**
  - P-001 (North Side)
  - P-002 (South Side)
  
- **4 Nozzles:**
  - N-001: Pump P-001, Petrol
  - N-002: Pump P-001, Diesel
  - N-003: Pump P-002, Petrol
  - N-004: Pump P-002, HOBC

### Storage Tanks
- **T-001:** Petrol (10,000L capacity, 5,000L current stock)
- **T-002:** Diesel (15,000L capacity)
- **T-003:** HOBC (8,000L capacity)

### Live Data
- **20 Completed Dispensing Transactions** (throughout today)
- **2 Active Dispensing Events** (currently in progress)
- **1 Active Shift** (Morning shift with operator Hassan Ali)

---

## 🎯 Demo Flow

### Step 1: Dashboard Overview
**Navigate to:** `/dashboard`

**What to show:**
- Today's sales summary
- Tank stock levels with visual indicators
- Current fuel prices
- Open shifts
- **NEW:** Nozzle Summary Panel showing:
  - 2 nozzles ACTIVE (green, pulsing)
  - 2 nozzles IDLE (gray)
  - Today's total liters and sales
  - Real-time updates every 5 seconds

### Step 2: Nozzle Status Dashboard
**Navigate to:** `/dashboard/nozzle-status` (click "Nozzle Status" in sidebar)

**What to show:**
- Individual cards for all 4 nozzles
- Summary bar at top with overall statistics
- 2 nozzles showing "Dispensing in progress..." with pulse animation
- Click any nozzle card to see:
  - Today's detailed metrics
  - Active dispensing info (if in progress)
  - Recent 10 transactions
- Use filters:
  - Search by nozzle number
  - Filter by fuel type
  - Filter by pump

**Key Features:**
- Auto-scaling: Add new nozzles in equipment setup, they appear automatically
- Real-time: Updates every 5 seconds
- Color coding: 🟢 Active, ⚪ Idle, 🔴 Error, 🟠 Offline

### Step 3: Nozzle Logs
**Navigate to:** `/dashboard/nozzle-logs` (click "Nozzle Logs" in sidebar)

**What to show:**
- Detailed table of all 20+ transactions
- Date range filter (default: last 7 days)
- Status filter (All, Completed, In Progress, etc.)
- Summary cards showing totals
- Export to CSV functionality
- Each row shows:
  - Date & time
  - Nozzle & pump
  - Fuel type
  - Meter readings (start/end)
  - Liters dispensed
  - Price and total amount
  - Payment method
  - Status badge

### Step 4: Reports - Nozzle Analytics
**Navigate to:** `/dashboard/reports`

**What to show:**
- Click **"Nozzle Dispensing"** tab
- Summary cards:
  - Total liters dispensed
  - Total revenue
  - Transaction count
  - Average transaction value
- **Performance by Nozzle:**
  - Top performing nozzles
  - Revenue and volume per nozzle
  - Average liters per transaction
- **Breakdown by Fuel Type:**
  - Revenue and volume per fuel type
- **Breakdown by Payment Method:**
  - Cash vs Card distribution
- **Peak Hours Analysis:**
  - Visual bar chart showing busiest hours
  - Transaction counts per hour

### Step 5: Equipment Management
**Navigate to:** `/dashboard/pumps`

**What to show:**
- View existing pumps and nozzles
- Add a new nozzle (it will automatically appear in Nozzle Status Dashboard)
- Edit nozzle details
- Calibration dates

---

## 🎨 Key Features to Highlight

### 1. Real-Time Monitoring
- Dashboard updates every 5 seconds
- Live status indicators with pulse animations
- Active dispensing events visible in real-time

### 2. Individual Nozzle Visibility
- Each nozzle has its own card
- Per-nozzle metrics (liters, sales, transactions)
- Click for detailed view

### 3. Auto-Scaling
- Add new nozzles in equipment setup
- They automatically appear in all dashboards
- No code changes needed

### 4. Comprehensive Tracking
- Start and end meter readings
- Automatic calculation of liters and amounts
- Price snapshot at time of dispensing
- Operator and shift tracking

### 5. Powerful Filtering
- Search by nozzle, pump, fuel type
- Date range selection
- Status filtering
- Real-time filter results

### 6. Export Capabilities
- CSV export from logs page
- Includes all transaction details
- Ready for external analysis

### 7. Analytics & Insights
- Performance comparison across nozzles
- Peak hours identification
- Payment method distribution
- Fuel type breakdown

---

## 🔄 Simulating Live Activity

To demonstrate real-time updates:

1. Open **Nozzle Status Dashboard** in one browser window
2. Open **Nozzle Logs** in another window
3. Watch the 2 active dispensing events (they show as "In Progress")
4. The dashboard refreshes every 5 seconds automatically
5. Active nozzles pulse green

---

## 🧪 Testing Scenarios

### Scenario 1: Monitor Active Dispensing
1. Go to Nozzle Status Dashboard
2. See 2 nozzles with green pulsing indicators
3. Click on an active nozzle
4. View "Active Dispensing" section showing:
   - Start time
   - Start meter reading
   - Price per liter

### Scenario 2: View Transaction History
1. Go to Nozzle Logs
2. See 20+ completed transactions
3. Filter by date range (last 7 days)
4. Filter by status (Completed)
5. Export to CSV

### Scenario 3: Analyze Performance
1. Go to Reports → Nozzle Dispensing tab
2. View top performing nozzles
3. Check peak hours (busiest times)
4. Compare fuel types
5. See payment method distribution

### Scenario 4: Add New Equipment
1. Go to Pumps & Nozzles
2. Add a new nozzle
3. Go back to Nozzle Status Dashboard
4. See the new nozzle automatically appear
5. It starts with IDLE status

---

## 📱 Mobile Responsiveness

The dashboard is fully responsive:
- Desktop: 4 cards per row
- Tablet: 2-3 cards per row
- Mobile: 1 card per row

Test by resizing your browser window.

---

## 🔧 Troubleshooting

### Issue: Can't see any data
**Solution:** Make sure you're logged in with one of the accounts above.

### Issue: "Referenced record does not exist" error
**Solution:** You're not logged in. Go to `/auth/login` and sign in.

### Issue: No nozzles showing
**Solution:** Database needs to be seeded. Run:
```bash
npx prisma db seed
```

### Issue: Hydration warnings in console
**Solution:** These are harmless and have been suppressed. They don't affect functionality.

---

## 🗑️ Resetting Demo Data

To flush all data and start fresh:

```bash
npx prisma migrate reset --force
```

This will:
1. Drop all data
2. Reapply migrations
3. Run seed script automatically
4. Create fresh demo data

---

## 📊 Demo Statistics

**Database Contains:**
- 1 Organization
- 1 Station
- 4 Users (Owner, Manager, Operator, Accountant)
- 3 Fuel Types
- 3 Storage Tanks
- 2 Pumps
- 4 Nozzles
- 20 Completed Dispensing Logs
- 2 Active Dispensing Logs
- 1 Active Shift
- Initial stock and purchase records

**Total Transactions Today:** 22 (20 completed + 2 in progress)

---

## 🎉 Demo Highlights

1. **Real-time monitoring** - See live status updates
2. **Individual nozzle cards** - Each nozzle has its own dashboard
3. **Auto-scaling** - New nozzles appear automatically
4. **Comprehensive analytics** - Performance, trends, insights
5. **Export capabilities** - CSV export for offline analysis
6. **Professional UI** - Modern, clean, intuitive design
7. **Mobile responsive** - Works on all devices

---

## 📞 Support

If you encounter any issues during the demo:
1. Check that you're logged in
2. Verify the dev server is running (`npm run dev`)
3. Check browser console for errors
4. Restart the application if needed

---

**Ready to Demo!** 🚀

Start at http://localhost:3000 and log in with any of the credentials above.
