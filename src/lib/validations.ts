import { z } from 'zod';

// ============================================================================
// COMMON VALIDATIONS
// ============================================================================

export const pakistaniPhoneSchema = z
  .string()
  .regex(/^03\d{9}$/, 'Invalid Pakistani phone number (format: 03XXXXXXXXX)');

export const cnicSchema = z
  .string()
  .regex(/^\d{5}-\d{7}-\d$/, 'Invalid CNIC format (format: XXXXX-XXXXXXX-X)');

export const positiveDecimalSchema = z
  .number()
  .positive('Must be a positive number')
  .or(z.string().regex(/^\d+(\.\d+)?$/).transform(Number));

export const uuidSchema = z.string().uuid('Invalid ID format');

// ============================================================================
// FUEL TYPES
// ============================================================================

export const createFuelTypeSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  code: z.string().min(1, 'Code is required').max(10).toUpperCase(),
  unit: z.enum(['LITER', 'KG']),
  isActive: z.boolean().default(true),
});

export const updateFuelTypeSchema = createFuelTypeSchema.partial();

export type CreateFuelTypeInput = z.infer<typeof createFuelTypeSchema>;
export type UpdateFuelTypeInput = z.infer<typeof updateFuelTypeSchema>;

// ============================================================================
// STORAGE TANKS
// ============================================================================

export const createStorageTankSchema = z.object({
  fuelTypeId: uuidSchema,
  tankNumber: z.string().min(1, 'Tank number is required').max(20),
  capacityLiters: positiveDecimalSchema,
  minimumThresholdLiters: positiveDecimalSchema,
  installationDate: z.string().datetime().optional(),
  lastCalibrationDate: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});

export const updateStorageTankSchema = createStorageTankSchema.partial();

export type CreateStorageTankInput = z.infer<typeof createStorageTankSchema>;
export type UpdateStorageTankInput = z.infer<typeof updateStorageTankSchema>;

// ============================================================================
// TANK CALIBRATION POINTS
// ============================================================================

export const tankCalibrationPointSchema = z.object({
  dipCm: positiveDecimalSchema,
  volumeLiters: positiveDecimalSchema,
});

export const importCalibrationPointsSchema = z.object({
  tankId: uuidSchema,
  points: z.array(tankCalibrationPointSchema).min(2, 'At least 2 calibration points required'),
});

export type TankCalibrationPointInput = z.infer<typeof tankCalibrationPointSchema>;
export type ImportCalibrationPointsInput = z.infer<typeof importCalibrationPointsSchema>;

// ============================================================================
// PUMPS
// ============================================================================

export const createPumpSchema = z.object({
  pumpNumber: z.string().min(1, 'Pump number is required').max(20),
  location: z.string().max(100).optional(),
  installationDate: z.string().datetime().optional(),
  lastMaintenanceDate: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});

export const updatePumpSchema = createPumpSchema.partial();

export type CreatePumpInput = z.infer<typeof createPumpSchema>;
export type UpdatePumpInput = z.infer<typeof updatePumpSchema>;

// ============================================================================
// NOZZLES
// ============================================================================

export const createNozzleSchema = z.object({
  pumpId: uuidSchema,
  fuelTypeId: uuidSchema,
  tankId: uuidSchema,
  nozzleNumber: z.string().min(1, 'Nozzle number is required').max(20),
  lastCalibrationDate: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});

export const updateNozzleSchema = createNozzleSchema.partial();

export type CreateNozzleInput = z.infer<typeof createNozzleSchema>;
export type UpdateNozzleInput = z.infer<typeof updateNozzleSchema>;

// ============================================================================
// FUEL PRICES
// ============================================================================

export const createFuelPriceSchema = z.object({
  fuelTypeId: uuidSchema,
  price: positiveDecimalSchema,
  effectiveAt: z.string().datetime(),
  reason: z.string().max(500).optional(),
  sourceRef: z.string().max(100).optional(),
});

export type CreateFuelPriceInput = z.infer<typeof createFuelPriceSchema>;

// ============================================================================
// SUPPLIERS
// ============================================================================

export const createSupplierSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  companyType: z.enum(['OMC', 'Distributor']),
  contactPerson: z.string().max(100).optional(),
  phoneNumber: pakistaniPhoneSchema.optional(),
  email: z.string().email().optional(),
  address: z.string().max(500).optional(),
  ntnNumber: z.string().min(7).max(9).optional(),
  strnNumber: z.string().length(13).optional(),
  creditDays: z.number().int().min(0).max(365).optional(),
  isActive: z.boolean().default(true),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;

// ============================================================================
// FUEL PURCHASES
// ============================================================================

export const createFuelPurchaseSchema = z.object({
  purchaseDate: z.string().datetime(),
  supplierId: uuidSchema,
  tankId: uuidSchema,
  fuelTypeId: uuidSchema,
  quantityOrdered: positiveDecimalSchema,
  quantityReceived: positiveDecimalSchema,
  ratePerLiter: positiveDecimalSchema,
  invoiceNumber: z.string().min(1, 'Invoice number is required').max(100),
  deliveryNoteNumber: z.string().max(100).optional(),
  vehicleNumber: z.string().max(20).optional(),
  driverName: z.string().max(100).optional(),
  driverCnic: cnicSchema.optional(),
  paymentStatus: z.enum(['PENDING', 'PARTIAL', 'PAID']).default('PENDING'),
  paymentDueDate: z.string().datetime().optional(),
  status: z.enum(['DRAFT', 'RECEIVED', 'APPROVED']).default('DRAFT'),
});

export const updateFuelPurchaseSchema = createFuelPurchaseSchema.partial();

export const approvePurchaseSchema = z.object({
  approvedBy: uuidSchema,
});

export type CreateFuelPurchaseInput = z.infer<typeof createFuelPurchaseSchema>;
export type UpdateFuelPurchaseInput = z.infer<typeof updateFuelPurchaseSchema>;
export type ApprovePurchaseInput = z.infer<typeof approvePurchaseSchema>;

// ============================================================================
// SHIFTS
// ============================================================================

export const openShiftSchema = z.object({
  shiftDate: z.string().datetime(),
  shiftType: z.enum(['MORNING', 'EVENING', 'NIGHT']),
  operatorId: uuidSchema,
  supervisorId: uuidSchema.optional(),
  openingCash: positiveDecimalSchema,
  notes: z.string().max(1000).optional(),
});

export const closeShiftSchema = z.object({
  closingCash: positiveDecimalSchema,
  notes: z.string().max(1000).optional(),
});

export type OpenShiftInput = z.infer<typeof openShiftSchema>;
export type CloseShiftInput = z.infer<typeof closeShiftSchema>;

// ============================================================================
// SALES TRANSACTIONS
// ============================================================================

export const createSaleSchema = z.object({
  shiftId: uuidSchema.optional(),
  nozzleId: uuidSchema,
  fuelTypeId: uuidSchema,
  openingMeter: positiveDecimalSchema,
  closingMeter: positiveDecimalSchema,
  paymentMethod: z.enum(['CASH', 'CARD', 'JAZZCASH', 'EASYPAISA', 'BANK']),
  paymentReference: z.string().max(100).optional(),
  operatorId: uuidSchema.optional(),
}).refine((data) => data.closingMeter > data.openingMeter, {
  message: 'Closing meter must be greater than opening meter',
  path: ['closingMeter'],
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;

// ============================================================================
// DIP READINGS
// ============================================================================

export const createDipReadingSchema = z.object({
  tankId: uuidSchema,
  fuelTypeId: uuidSchema,
  readingDate: z.string().datetime(),
  readingType: z.enum(['OPENING', 'CLOSING']),
  dipReadingCm: positiveDecimalSchema,
  temperatureC: z.number().min(-50).max(100).optional(),
  waterLevelCm: positiveDecimalSchema.optional(),
  notes: z.string().max(1000).optional(),
});

export type CreateDipReadingInput = z.infer<typeof createDipReadingSchema>;

// ============================================================================
// EXPENSES
// ============================================================================

export const createExpenseSchema = z.object({
  expenseDate: z.string().datetime(),
  category: z.enum(['SALARY', 'ELECTRICITY', 'MAINTENANCE', 'SUPPLIES', 'OTHER']),
  description: z.string().min(1, 'Description is required').max(500),
  amount: positiveDecimalSchema,
  paymentMethod: z.enum(['CASH', 'CARD', 'JAZZCASH', 'EASYPAISA', 'BANK']),
  vendorName: z.string().max(200).optional(),
  receiptNumber: z.string().max(100).optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).default('PENDING'),
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const approveExpenseSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  approvedBy: uuidSchema,
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type ApproveExpenseInput = z.infer<typeof approveExpenseSchema>;

// ============================================================================
// IDEMPOTENCY
// ============================================================================

export const idempotencyKeySchema = z.string().uuid('Invalid idempotency key format');
