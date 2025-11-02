-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('OWNER', 'MANAGER', 'OPERATOR', 'ACCOUNTANT');

-- CreateEnum
CREATE TYPE "FuelUnit" AS ENUM ('LITER', 'KG');

-- CreateEnum
CREATE TYPE "SupplierType" AS ENUM ('OMC', 'Distributor');

-- CreateEnum
CREATE TYPE "PurchaseStatus" AS ENUM ('DRAFT', 'RECEIVED', 'APPROVED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID');

-- CreateEnum
CREATE TYPE "ReadingType" AS ENUM ('OPENING', 'CLOSING', 'INTERMEDIATE');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD', 'JAZZCASH', 'EASYPAISA', 'BANK');

-- CreateEnum
CREATE TYPE "StockSourceType" AS ENUM ('PURCHASE', 'SALE', 'ADJUSTMENT', 'RECONCILIATION', 'TRANSFER');

-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('SALARY', 'ELECTRICITY', 'MAINTENANCE', 'SUPPLIES', 'OTHER');

-- CreateEnum
CREATE TYPE "ExpenseStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ShiftType" AS ENUM ('MORNING', 'EVENING', 'NIGHT');

-- CreateEnum
CREATE TYPE "ShiftStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "LicenseStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'PENDING_RENEWAL');

-- CreateEnum
CREATE TYPE "CalibrationStatus" AS ENUM ('PASS', 'FAIL');

-- CreateEnum
CREATE TYPE "NotificationPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "FileKind" AS ENUM ('DOCUMENT', 'IMAGE');

-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stations" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "station_id" TEXT,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone_number" TEXT,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login" TIMESTAMP(3),
    "profile_image_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fuel_types" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "unit" "FuelUnit" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fuel_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_tanks" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "tank_number" TEXT NOT NULL,
    "capacity_liters" DECIMAL(18,3) NOT NULL,
    "minimum_threshold_liters" DECIMAL(18,3) NOT NULL,
    "installation_date" TIMESTAMP(3),
    "last_calibration_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storage_tanks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pumps" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "pump_number" TEXT NOT NULL,
    "location" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "installation_date" TIMESTAMP(3),
    "last_maintenance_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pumps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nozzles" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "pump_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "tank_id" TEXT NOT NULL,
    "nozzle_number" TEXT NOT NULL,
    "last_calibration_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nozzles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tank_calibration_points" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "tank_id" TEXT NOT NULL,
    "dip_cm" DECIMAL(18,3) NOT NULL,
    "volume_liters" DECIMAL(18,3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tank_calibration_points_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "company_type" "SupplierType" NOT NULL,
    "contact_person" TEXT,
    "phone_number" TEXT,
    "email" TEXT,
    "address" TEXT,
    "ntn_number" TEXT,
    "strn_number" TEXT,
    "credit_days" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fuel_purchases" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "purchase_date" TIMESTAMP(3) NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "tank_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "quantity_ordered" DECIMAL(18,3) NOT NULL,
    "quantity_received" DECIMAL(18,3) NOT NULL,
    "rate_per_liter" DECIMAL(18,4) NOT NULL,
    "total_amount" DECIMAL(18,4) NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "delivery_note_number" TEXT,
    "vehicle_number" TEXT,
    "driver_name" TEXT,
    "driver_cnic" TEXT,
    "variance_liters" DECIMAL(18,3) NOT NULL,
    "payment_status" "PaymentStatus" NOT NULL,
    "payment_due_date" TIMESTAMP(3),
    "created_by" TEXT NOT NULL,
    "approved_by" TEXT,
    "status" "PurchaseStatus" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fuel_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nozzle_meter_snapshots" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "nozzle_id" TEXT NOT NULL,
    "shift_id" TEXT,
    "reading_type" "ReadingType" NOT NULL,
    "meter_reading" DECIMAL(18,3) NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL,
    "recorded_by" TEXT NOT NULL,

    CONSTRAINT "nozzle_meter_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_transactions" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "transaction_at" TIMESTAMP(3) NOT NULL,
    "shift_id" TEXT NOT NULL,
    "nozzle_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "opening_meter" DECIMAL(18,3) NOT NULL,
    "closing_meter" DECIMAL(18,3) NOT NULL,
    "quantity_sold" DECIMAL(18,3) NOT NULL,
    "price_id" TEXT NOT NULL,
    "rate_per_liter_snapshot" DECIMAL(18,4) NOT NULL,
    "total_amount" DECIMAL(18,4) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "payment_reference" TEXT,
    "operator_id" TEXT NOT NULL,
    "invoice_number" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_dip_readings" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "tank_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "reading_date" DATE NOT NULL,
    "reading_time" TIMESTAMP(3) NOT NULL,
    "reading_type" "ReadingType" NOT NULL,
    "dip_reading_cm" DECIMAL(18,3) NOT NULL,
    "calculated_volume_liters" DECIMAL(18,3) NOT NULL,
    "temperature_c" DECIMAL(5,2),
    "water_level_cm" DECIMAL(18,3),
    "recorded_by" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_dip_readings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_ledger" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "tank_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "source_type" "StockSourceType" NOT NULL,
    "source_id" TEXT NOT NULL,
    "quantity_liters" DECIMAL(18,3) NOT NULL,
    "unit_price" DECIMAL(18,4),
    "occurred_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT NOT NULL,

    CONSTRAINT "stock_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "expense_date" TIMESTAMP(3) NOT NULL,
    "category" "ExpenseCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "vendor_name" TEXT,
    "receipt_number" TEXT,
    "approved_by" TEXT,
    "recorded_by" TEXT NOT NULL,
    "status" "ExpenseStatus" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "shift_date" DATE NOT NULL,
    "shift_type" "ShiftType" NOT NULL,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3),
    "operator_id" TEXT NOT NULL,
    "supervisor_id" TEXT,
    "opening_cash" DECIMAL(18,4) NOT NULL,
    "closing_cash" DECIMAL(18,4),
    "expected_cash" DECIMAL(18,4),
    "cash_variance" DECIMAL(18,4),
    "status" "ShiftStatus" NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMP(3),

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fuel_prices" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "price" DECIMAL(18,4) NOT NULL,
    "effective_at" TIMESTAMP(3) NOT NULL,
    "reason" TEXT,
    "source_ref" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fuel_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "station_settings" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "low_stock_liters" DECIMAL(18,3) NOT NULL DEFAULT 500,
    "variance_percent_threshold" DECIMAL(5,2) NOT NULL DEFAULT 2.00,
    "shift_variance_pkr_threshold" DECIMAL(18,4) NOT NULL DEFAULT 500,
    "business_day_start" TEXT NOT NULL DEFAULT '00:00',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "station_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "licenses" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "license_type" TEXT NOT NULL,
    "license_number" TEXT NOT NULL,
    "issue_date" TIMESTAMP(3) NOT NULL,
    "expiry_date" TIMESTAMP(3) NOT NULL,
    "issuing_authority" TEXT NOT NULL,
    "renewal_fee" DECIMAL(18,4),
    "status" "LicenseStatus" NOT NULL,
    "document_file_id" TEXT,
    "alert_days_before" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "licenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pump_calibration" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "nozzle_id" TEXT NOT NULL,
    "calibration_date" TIMESTAMP(3) NOT NULL,
    "certificate_number" TEXT NOT NULL,
    "calibrated_by" TEXT NOT NULL,
    "next_calibration_date" TIMESTAMP(3) NOT NULL,
    "accuracy_percentage" DECIMAL(5,2) NOT NULL,
    "status" "CalibrationStatus" NOT NULL,
    "document_file_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pump_calibration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "user_id" TEXT,
    "notification_type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "priority" "NotificationPriority" NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "action_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "files" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "kind" "FileKind" NOT NULL,
    "file_name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "uploaded_by" TEXT NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "fuel_types_organization_id_code_key" ON "fuel_types"("organization_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "storage_tanks_station_id_tank_number_key" ON "storage_tanks"("station_id", "tank_number");

-- CreateIndex
CREATE UNIQUE INDEX "pumps_station_id_pump_number_key" ON "pumps"("station_id", "pump_number");

-- CreateIndex
CREATE UNIQUE INDEX "nozzles_station_id_nozzle_number_key" ON "nozzles"("station_id", "nozzle_number");

-- CreateIndex
CREATE UNIQUE INDEX "tank_calibration_points_tank_id_dip_cm_key" ON "tank_calibration_points"("tank_id", "dip_cm");

-- CreateIndex
CREATE INDEX "fuel_purchases_purchase_date_idx" ON "fuel_purchases"("purchase_date");

-- CreateIndex
CREATE UNIQUE INDEX "fuel_purchases_station_id_invoice_number_key" ON "fuel_purchases"("station_id", "invoice_number");

-- CreateIndex
CREATE INDEX "sales_transactions_transaction_at_idx" ON "sales_transactions"("transaction_at");

-- CreateIndex
CREATE INDEX "sales_transactions_nozzle_id_idx" ON "sales_transactions"("nozzle_id");

-- CreateIndex
CREATE INDEX "daily_dip_readings_tank_id_reading_date_idx" ON "daily_dip_readings"("tank_id", "reading_date");

-- CreateIndex
CREATE INDEX "stock_ledger_tank_id_occurred_at_idx" ON "stock_ledger"("tank_id", "occurred_at");

-- CreateIndex
CREATE INDEX "stock_ledger_station_id_occurred_at_idx" ON "stock_ledger"("station_id", "occurred_at");

-- CreateIndex
CREATE INDEX "expenses_expense_date_idx" ON "expenses"("expense_date");

-- CreateIndex
CREATE UNIQUE INDEX "ux_one_open_shift" ON "shifts"("operator_id", "station_id", "status");

-- CreateIndex
CREATE INDEX "fuel_prices_fuel_type_id_station_id_effective_at_idx" ON "fuel_prices"("fuel_type_id", "station_id", "effective_at");

-- CreateIndex
CREATE UNIQUE INDEX "station_settings_station_id_key" ON "station_settings"("station_id");

-- AddForeignKey
ALTER TABLE "stations" ADD CONSTRAINT "stations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_types" ADD CONSTRAINT "fuel_types_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_tanks" ADD CONSTRAINT "storage_tanks_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_tanks" ADD CONSTRAINT "storage_tanks_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pumps" ADD CONSTRAINT "pumps_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzles" ADD CONSTRAINT "nozzles_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzles" ADD CONSTRAINT "nozzles_pump_id_fkey" FOREIGN KEY ("pump_id") REFERENCES "pumps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzles" ADD CONSTRAINT "nozzles_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzles" ADD CONSTRAINT "nozzles_tank_id_fkey" FOREIGN KEY ("tank_id") REFERENCES "storage_tanks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tank_calibration_points" ADD CONSTRAINT "tank_calibration_points_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tank_calibration_points" ADD CONSTRAINT "tank_calibration_points_tank_id_fkey" FOREIGN KEY ("tank_id") REFERENCES "storage_tanks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_purchases" ADD CONSTRAINT "fuel_purchases_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_purchases" ADD CONSTRAINT "fuel_purchases_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_purchases" ADD CONSTRAINT "fuel_purchases_tank_id_fkey" FOREIGN KEY ("tank_id") REFERENCES "storage_tanks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_purchases" ADD CONSTRAINT "fuel_purchases_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_meter_snapshots" ADD CONSTRAINT "nozzle_meter_snapshots_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_meter_snapshots" ADD CONSTRAINT "nozzle_meter_snapshots_nozzle_id_fkey" FOREIGN KEY ("nozzle_id") REFERENCES "nozzles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_meter_snapshots" ADD CONSTRAINT "nozzle_meter_snapshots_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_nozzle_id_fkey" FOREIGN KEY ("nozzle_id") REFERENCES "nozzles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_price_id_fkey" FOREIGN KEY ("price_id") REFERENCES "fuel_prices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_dip_readings" ADD CONSTRAINT "daily_dip_readings_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_dip_readings" ADD CONSTRAINT "daily_dip_readings_tank_id_fkey" FOREIGN KEY ("tank_id") REFERENCES "storage_tanks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_dip_readings" ADD CONSTRAINT "daily_dip_readings_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_tank_id_fkey" FOREIGN KEY ("tank_id") REFERENCES "storage_tanks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_prices" ADD CONSTRAINT "fuel_prices_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_prices" ADD CONSTRAINT "fuel_prices_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_settings" ADD CONSTRAINT "station_settings_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "licenses" ADD CONSTRAINT "licenses_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pump_calibration" ADD CONSTRAINT "pump_calibration_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pump_calibration" ADD CONSTRAINT "pump_calibration_nozzle_id_fkey" FOREIGN KEY ("nozzle_id") REFERENCES "nozzles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
