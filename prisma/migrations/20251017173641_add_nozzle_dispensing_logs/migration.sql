-- CreateEnum
CREATE TYPE "NozzleStatus" AS ENUM ('IDLE', 'ACTIVE', 'ERROR', 'DISCONNECTED');

-- CreateEnum
CREATE TYPE "DispensingStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'INCOMPLETE', 'CANCELLED');

-- AlterTable
ALTER TABLE "nozzles" ADD COLUMN     "current_status" "NozzleStatus" NOT NULL DEFAULT 'IDLE',
ADD COLUMN     "initial_reading" DECIMAL(18,3);

-- CreateTable
CREATE TABLE "nozzle_dispensing_logs" (
    "id" TEXT NOT NULL,
    "station_id" TEXT NOT NULL,
    "nozzle_id" TEXT NOT NULL,
    "pump_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "shift_id" TEXT,
    "operator_id" TEXT,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3),
    "start_meter_reading" DECIMAL(18,3) NOT NULL,
    "end_meter_reading" DECIMAL(18,3),
    "liters_dispensed" DECIMAL(18,3),
    "price_per_liter" DECIMAL(18,4) NOT NULL,
    "total_amount" DECIMAL(18,4),
    "status" "DispensingStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "payment_method" "PaymentMethod",
    "customer_reference" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nozzle_dispensing_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "nozzle_dispensing_logs_nozzle_id_start_time_idx" ON "nozzle_dispensing_logs"("nozzle_id", "start_time");

-- CreateIndex
CREATE INDEX "nozzle_dispensing_logs_station_id_start_time_idx" ON "nozzle_dispensing_logs"("station_id", "start_time");

-- CreateIndex
CREATE INDEX "nozzle_dispensing_logs_status_idx" ON "nozzle_dispensing_logs"("status");

-- AddForeignKey
ALTER TABLE "nozzle_dispensing_logs" ADD CONSTRAINT "nozzle_dispensing_logs_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_dispensing_logs" ADD CONSTRAINT "nozzle_dispensing_logs_nozzle_id_fkey" FOREIGN KEY ("nozzle_id") REFERENCES "nozzles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_dispensing_logs" ADD CONSTRAINT "nozzle_dispensing_logs_pump_id_fkey" FOREIGN KEY ("pump_id") REFERENCES "pumps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_dispensing_logs" ADD CONSTRAINT "nozzle_dispensing_logs_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "fuel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nozzle_dispensing_logs" ADD CONSTRAINT "nozzle_dispensing_logs_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
