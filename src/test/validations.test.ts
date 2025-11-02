import { describe, it, expect } from 'vitest';
import {
  createFuelTypeSchema,
  createStorageTankSchema,
  createPumpSchema,
  createNozzleSchema,
  createFuelPriceSchema,
  createSaleSchema,
  openShiftSchema,
  closeShiftSchema,
  pakistaniPhoneSchema,
  cnicSchema,
} from '@/lib/validations';

describe('Validation Schemas', () => {
  describe('pakistaniPhoneSchema', () => {
    it('should accept valid Pakistani phone numbers', () => {
      expect(() => pakistaniPhoneSchema.parse('03001234567')).not.toThrow();
      expect(() => pakistaniPhoneSchema.parse('03459876543')).not.toThrow();
    });

    it('should reject invalid phone numbers', () => {
      expect(() => pakistaniPhoneSchema.parse('0300123456')).toThrow();
      expect(() => pakistaniPhoneSchema.parse('04001234567')).toThrow();
      expect(() => pakistaniPhoneSchema.parse('3001234567')).toThrow();
    });
  });

  describe('cnicSchema', () => {
    it('should accept valid CNIC format', () => {
      expect(() => cnicSchema.parse('42101-1234567-1')).not.toThrow();
      expect(() => cnicSchema.parse('12345-6789012-3')).not.toThrow();
    });

    it('should reject invalid CNIC format', () => {
      expect(() => cnicSchema.parse('4210112345671')).toThrow();
      expect(() => cnicSchema.parse('42101-123456-1')).toThrow();
    });
  });

  describe('createFuelTypeSchema', () => {
    it('should accept valid fuel type data', () => {
      const validData = {
        name: 'Petrol',
        code: 'PTL',
        unit: 'LITER' as const,
        isActive: true,
      };
      expect(() => createFuelTypeSchema.parse(validData)).not.toThrow();
    });

    it('should convert code to uppercase', () => {
      const data = {
        name: 'Diesel',
        code: 'dsl',
        unit: 'LITER' as const,
      };
      const result = createFuelTypeSchema.parse(data);
      expect(result.code).toBe('DSL');
    });

    it('should reject invalid unit', () => {
      const invalidData = {
        name: 'Petrol',
        code: 'PTL',
        unit: 'GALLON',
      };
      expect(() => createFuelTypeSchema.parse(invalidData)).toThrow();
    });

    it('should require name and code', () => {
      expect(() => createFuelTypeSchema.parse({ unit: 'LITER' })).toThrow();
    });
  });

  describe('createStorageTankSchema', () => {
    it('should accept valid tank data', () => {
      const validData = {
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174000',
        tankNumber: 'T-001',
        capacityLiters: 10000,
        minimumThresholdLiters: 1000,
        isActive: true,
      };
      expect(() => createStorageTankSchema.parse(validData)).not.toThrow();
    });

    it('should reject negative capacity', () => {
      const invalidData = {
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174000',
        tankNumber: 'T-001',
        capacityLiters: -1000,
        minimumThresholdLiters: 1000,
      };
      expect(() => createStorageTankSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid UUID', () => {
      const invalidData = {
        fuelTypeId: 'not-a-uuid',
        tankNumber: 'T-001',
        capacityLiters: 10000,
        minimumThresholdLiters: 1000,
      };
      expect(() => createStorageTankSchema.parse(invalidData)).toThrow();
    });
  });

  describe('createSaleSchema', () => {
    it('should accept valid sale data', () => {
      const validData = {
        shiftId: '123e4567-e89b-12d3-a456-426614174000',
        nozzleId: '123e4567-e89b-12d3-a456-426614174001',
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174002',
        openingMeter: 1000,
        closingMeter: 1050,
        paymentMethod: 'CASH' as const,
        operatorId: '123e4567-e89b-12d3-a456-426614174003',
      };
      expect(() => createSaleSchema.parse(validData)).not.toThrow();
    });

    it('should reject when closing meter <= opening meter', () => {
      const invalidData = {
        shiftId: '123e4567-e89b-12d3-a456-426614174000',
        nozzleId: '123e4567-e89b-12d3-a456-426614174001',
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174002',
        openingMeter: 1050,
        closingMeter: 1000,
        paymentMethod: 'CASH' as const,
        operatorId: '123e4567-e89b-12d3-a456-426614174003',
      };
      expect(() => createSaleSchema.parse(invalidData)).toThrow();
    });

    it('should accept valid payment methods', () => {
      const paymentMethods = ['CASH', 'CARD', 'JAZZCASH', 'EASYPAISA', 'BANK'];
      paymentMethods.forEach((method) => {
        const data = {
          shiftId: '123e4567-e89b-12d3-a456-426614174000',
          nozzleId: '123e4567-e89b-12d3-a456-426614174001',
          fuelTypeId: '123e4567-e89b-12d3-a456-426614174002',
          openingMeter: 1000,
          closingMeter: 1050,
          paymentMethod: method,
          operatorId: '123e4567-e89b-12d3-a456-426614174003',
        };
        expect(() => createSaleSchema.parse(data)).not.toThrow();
      });
    });
  });

  describe('openShiftSchema', () => {
    it('should accept valid shift data', () => {
      const validData = {
        shiftDate: new Date().toISOString(),
        shiftType: 'MORNING' as const,
        operatorId: '123e4567-e89b-12d3-a456-426614174000',
        openingCash: 5000,
      };
      expect(() => openShiftSchema.parse(validData)).not.toThrow();
    });

    it('should reject negative opening cash', () => {
      const invalidData = {
        shiftDate: new Date().toISOString(),
        shiftType: 'MORNING' as const,
        operatorId: '123e4567-e89b-12d3-a456-426614174000',
        openingCash: -100,
      };
      expect(() => openShiftSchema.parse(invalidData)).toThrow();
    });

    it('should accept all shift types', () => {
      const shiftTypes = ['MORNING', 'EVENING', 'NIGHT'];
      shiftTypes.forEach((type) => {
        const data = {
          shiftDate: new Date().toISOString(),
          shiftType: type,
          operatorId: '123e4567-e89b-12d3-a456-426614174000',
          openingCash: 5000,
        };
        expect(() => openShiftSchema.parse(data)).not.toThrow();
      });
    });
  });

  describe('closeShiftSchema', () => {
    it('should accept valid closing data', () => {
      const validData = {
        closingCash: 15000,
        notes: 'Shift completed successfully',
      };
      expect(() => closeShiftSchema.parse(validData)).not.toThrow();
    });

    it('should reject negative closing cash', () => {
      const invalidData = {
        closingCash: -100,
      };
      expect(() => closeShiftSchema.parse(invalidData)).toThrow();
    });

    it('should accept without notes', () => {
      const validData = {
        closingCash: 15000,
      };
      expect(() => closeShiftSchema.parse(validData)).not.toThrow();
    });
  });

  describe('createFuelPriceSchema', () => {
    it('should accept valid price data', () => {
      const validData = {
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174000',
        price: 289.50,
        effectiveAt: new Date().toISOString(),
        reason: 'OGRA Notification',
        sourceRef: 'OGRA-2024-10-15',
      };
      expect(() => createFuelPriceSchema.parse(validData)).not.toThrow();
    });

    it('should reject negative price', () => {
      const invalidData = {
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174000',
        price: -100,
        effectiveAt: new Date().toISOString(),
      };
      expect(() => createFuelPriceSchema.parse(invalidData)).toThrow();
    });

    it('should accept without optional fields', () => {
      const validData = {
        fuelTypeId: '123e4567-e89b-12d3-a456-426614174000',
        price: 289.50,
        effectiveAt: new Date().toISOString(),
      };
      expect(() => createFuelPriceSchema.parse(validData)).not.toThrow();
    });
  });
});
