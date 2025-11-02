import { prisma } from './prisma';

/**
 * Resolve fuel price at a specific time
 */
export async function resolveFuelPrice(
  stationId: string,
  fuelTypeId: string,
  at: Date = new Date()
): Promise<{ id: string; price: number } | null> {
  const price = await prisma.fuelPrice.findFirst({
    where: {
      stationId,
      fuelTypeId,
      effectiveAt: {
        lte: at,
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

  if (!price) {
    return null;
  }

  return {
    id: price.id,
    price: Number(price.price),
  };
}

/**
 * Get current stock level for a tank from stock ledger
 */
export async function getCurrentStock(tankId: string): Promise<number> {
  const ledgerEntries = await prisma.stockLedger.findMany({
    where: { tankId },
    select: { quantityLiters: true },
  });

  const total = ledgerEntries.reduce((sum: number, entry: { quantityLiters: any }) => {
    return sum + Number(entry.quantityLiters);
  }, 0);

  return total;
}

/**
 * Check if tank has sufficient capacity for purchase
 */
export async function checkTankCapacity(
  tankId: string,
  quantityToAdd: number
): Promise<{ hasCapacity: boolean; currentStock: number; availableCapacity: number; tankCapacity: number }> {
  const tank = await prisma.storageTank.findUnique({
    where: { id: tankId },
    select: { capacityLiters: true },
  });

  if (!tank) {
    throw new Error('Tank not found');
  }

  const currentStock = await getCurrentStock(tankId);
  const tankCapacity = Number(tank.capacityLiters);
  const availableCapacity = tankCapacity - currentStock;
  const hasCapacity = availableCapacity >= quantityToAdd;

  return {
    hasCapacity,
    currentStock,
    availableCapacity,
    tankCapacity,
  };
}
