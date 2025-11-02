import { describe, it, expect, beforeEach, vi } from 'vitest';
import { resolveFuelPrice, getCurrentStock, checkTankCapacity } from '@/lib/price-resolver';
import { prisma } from '@/lib/prisma';

// Mock Prisma
vi.mock('@/lib/prisma', () => ({
  prisma: {
    fuelPrice: {
      findFirst: vi.fn(),
    },
    stockLedger: {
      findMany: vi.fn(),
    },
    storageTank: {
      findUnique: vi.fn(),
    },
  },
}));

describe('Price Resolver', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('resolveFuelPrice', () => {
    it('should resolve current price for fuel type', async () => {
      const mockPrice = {
        id: 'price-123',
        price: 289.50,
      };

      vi.mocked(prisma.fuelPrice.findFirst).mockResolvedValue(mockPrice as any);

      const result = await resolveFuelPrice(
        'station-123',
        'fuel-123',
        new Date('2024-10-15')
      );

      expect(result).toEqual({
        id: 'price-123',
        price: 289.50,
      });

      expect(prisma.fuelPrice.findFirst).toHaveBeenCalledWith({
        where: {
          stationId: 'station-123',
          fuelTypeId: 'fuel-123',
          effectiveAt: {
            lte: expect.any(Date),
          },
        },
        orderBy: {
          effectiveAt: 'desc',
        },
        select: {
          id: true,
          price: true,
        },
      });
    });

    it('should return null when no price found', async () => {
      vi.mocked(prisma.fuelPrice.findFirst).mockResolvedValue(null);

      const result = await resolveFuelPrice('station-123', 'fuel-123');

      expect(result).toBeNull();
    });

    it('should use current date by default', async () => {
      vi.mocked(prisma.fuelPrice.findFirst).mockResolvedValue({
        id: 'price-123',
        price: 289.50,
      } as any);

      await resolveFuelPrice('station-123', 'fuel-123');

      expect(prisma.fuelPrice.findFirst).toHaveBeenCalled();
    });
  });

  describe('getCurrentStock', () => {
    it('should calculate total stock from ledger entries', async () => {
      const mockLedgerEntries = [
        { quantityLiters: 5000 }, // Purchase
        { quantityLiters: -100 }, // Sale
        { quantityLiters: -50 },  // Sale
        { quantityLiters: 200 },  // Adjustment
      ];

      vi.mocked(prisma.stockLedger.findMany).mockResolvedValue(mockLedgerEntries as any);

      const result = await getCurrentStock('tank-123');

      expect(result).toBe(5050); // 5000 - 100 - 50 + 200
      expect(prisma.stockLedger.findMany).toHaveBeenCalledWith({
        where: { tankId: 'tank-123' },
        select: { quantityLiters: true },
      });
    });

    it('should return 0 for empty tank', async () => {
      vi.mocked(prisma.stockLedger.findMany).mockResolvedValue([]);

      const result = await getCurrentStock('tank-123');

      expect(result).toBe(0);
    });

    it('should handle negative total (should not happen in production)', async () => {
      const mockLedgerEntries = [
        { quantityLiters: 100 },
        { quantityLiters: -200 },
      ];

      vi.mocked(prisma.stockLedger.findMany).mockResolvedValue(mockLedgerEntries as any);

      const result = await getCurrentStock('tank-123');

      expect(result).toBe(-100);
    });
  });

  describe('checkTankCapacity', () => {
    it('should return true when capacity is sufficient', async () => {
      vi.mocked(prisma.storageTank.findUnique).mockResolvedValue({
        capacityLiters: 10000,
      } as any);

      vi.mocked(prisma.stockLedger.findMany).mockResolvedValue([
        { quantityLiters: 3000 },
      ] as any);

      const result = await checkTankCapacity('tank-123', 5000);

      expect(result).toEqual({
        hasCapacity: true,
        currentStock: 3000,
        availableCapacity: 7000,
        tankCapacity: 10000,
      });
    });

    it('should return false when capacity is insufficient', async () => {
      vi.mocked(prisma.storageTank.findUnique).mockResolvedValue({
        capacityLiters: 10000,
      } as any);

      vi.mocked(prisma.stockLedger.findMany).mockResolvedValue([
        { quantityLiters: 8000 },
      ] as any);

      const result = await checkTankCapacity('tank-123', 3000);

      expect(result).toEqual({
        hasCapacity: false,
        currentStock: 8000,
        availableCapacity: 2000,
        tankCapacity: 10000,
      });
    });

    it('should throw error when tank not found', async () => {
      vi.mocked(prisma.storageTank.findUnique).mockResolvedValue(null);

      await expect(checkTankCapacity('tank-123', 1000)).rejects.toThrow('Tank not found');
    });

    it('should handle exact capacity match', async () => {
      vi.mocked(prisma.storageTank.findUnique).mockResolvedValue({
        capacityLiters: 10000,
      } as any);

      vi.mocked(prisma.stockLedger.findMany).mockResolvedValue([
        { quantityLiters: 5000 },
      ] as any);

      const result = await checkTankCapacity('tank-123', 5000);

      expect(result.hasCapacity).toBe(true);
      expect(result.availableCapacity).toBe(5000);
    });
  });
});
