import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Container, Fuel, TrendingUp, AlertCircle, Gauge, Package } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { formatPKR, formatLiters } from '@/lib/utils';
import { getCurrentStock } from '@/lib/price-resolver';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { NozzleSummaryPanel } from '@/components/dashboard/nozzle-summary';

async function getDashboardData(stationId: string) {
  // Get counts
  const [tanks, pumps, nozzles, fuelTypes, shifts, prices] = await Promise.all([
    prisma.storageTank.count({ where: { stationId, isActive: true } }),
    prisma.pump.count({ where: { stationId, isActive: true } }),
    prisma.nozzle.count({ where: { stationId, isActive: true } }),
    prisma.fuelType.findMany({ 
      where: { isActive: true },
      select: { id: true, name: true, code: true }
    }),
    prisma.shift.findMany({
      where: { stationId, status: 'OPEN' },
      take: 5
    }),
    prisma.fuelPrice.findMany({
      where: { stationId },
      include: { fuelType: true },
      orderBy: { effectiveAt: 'desc' },
      take: 3
    })
  ]);

  // Get today's sales
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todaySales = await prisma.salesTransaction.aggregate({
    where: {
      stationId,
      transactionAt: { gte: today }
    },
    _sum: { totalAmount: true },
    _count: true
  });

  // Get tank stock levels
  const tanksList = await prisma.storageTank.findMany({
    where: { stationId, isActive: true },
    include: { fuelType: true },
    take: 5
  });

  const tanksWithStock = await Promise.all(
    tanksList.map(async (tank: any) => {
      const currentStock = await getCurrentStock(tank.id);
      const percentage = (currentStock / Number(tank.capacityLiters)) * 100;
      return {
        ...tank,
        currentStock,
        percentage,
        isLow: currentStock < Number(tank.minimumThresholdLiters)
      };
    })
  );

  const lowStockCount = tanksWithStock.filter(t => t.isLow).length;

  // Get operator names for shifts
  const shiftsWithOperators = await Promise.all(
    shifts.map(async (shift: any) => {
      const operator = await prisma.user.findUnique({
        where: { id: shift.operatorId },
        select: { fullName: true }
      });
      return {
        ...shift,
        operator: operator || { fullName: 'Unknown' }
      };
    })
  );

  return {
    tanks,
    pumps,
    nozzles,
    fuelTypes,
    shifts: shiftsWithOperators,
    prices,
    todaySales: {
      amount: Number(todaySales._sum.totalAmount || 0),
      count: todaySales._count
    },
    tanksWithStock,
    lowStockCount
  };
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user || !user.stationId) {
    return <div>Please contact admin to assign you to a station</div>;
  }

  const data = await getDashboardData(user.stationId);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your petrol station operations
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Sales</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(data.todaySales.amount)}</div>
            <p className="text-xs text-muted-foreground">
              {data.todaySales.count} {data.todaySales.count === 1 ? 'transaction' : 'transactions'} today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Storage Tanks</CardTitle>
            <Container className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.tanks}</div>
            <p className="text-xs text-muted-foreground">
              {data.lowStockCount > 0 ? `${data.lowStockCount} low stock` : 'All tanks OK'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Equipment</CardTitle>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.pumps} / {data.nozzles}</div>
            <p className="text-xs text-muted-foreground">Pumps / Nozzles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Shifts</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.shifts.length}</div>
            <p className="text-xs text-muted-foreground">
              {data.shifts.length > 0 ? 'Active operations' : 'No active shifts'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tank Stock Levels */}
      <Card>
        <CardHeader>
          <CardTitle>Tank Stock Levels</CardTitle>
          <CardDescription>Current inventory across all tanks</CardDescription>
        </CardHeader>
        <CardContent>
          {data.tanksWithStock.length > 0 ? (
            <div className="space-y-4">
              {data.tanksWithStock.map((tank) => (
                <div key={tank.id} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{tank.tankNumber}</span>
                      <span className="text-muted-foreground">- {tank.fuelType.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={tank.isLow ? 'text-red-600 font-medium' : ''}>
                        {formatLiters(tank.currentStock)}
                      </span>
                      <span className="text-muted-foreground">
                        / {formatLiters(Number(tank.capacityLiters))}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        tank.isLow ? 'bg-red-500' : tank.percentage > 70 ? 'bg-green-500' : 'bg-yellow-500'
                      }`}
                      style={{ width: `${Math.min(tank.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-8">
              No tanks configured yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nozzle Dispensing Status - Real-time monitoring */}
      <NozzleSummaryPanel />

      {/* Current Prices & Open Shifts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Current Fuel Prices</CardTitle>
            <CardDescription>Latest prices per liter</CardDescription>
          </CardHeader>
          <CardContent>
            {data.prices.length > 0 ? (
              <div className="space-y-3">
                {data.prices.map((price: any) => (
                  <div key={price.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Fuel className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">{price.fuelType.name}</span>
                    </div>
                    <span className="font-bold">{formatPKR(Number(price.price))}/L</span>
                  </div>
                ))}
                <Link href="/dashboard/prices">
                  <Button variant="outline" size="sm" className="w-full mt-2">
                    View All Prices
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-8">
                No prices configured
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Open Shifts</CardTitle>
            <CardDescription>Currently active operations</CardDescription>
          </CardHeader>
          <CardContent>
            {data.shifts.length > 0 ? (
              <div className="space-y-3">
                {data.shifts.map((shift: any) => (
                  <div key={shift.id} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                    <div>
                      <p className="font-medium text-sm">{shift.operator.fullName}</p>
                      <p className="text-xs text-muted-foreground">{shift.shiftType}</p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-8">
                No open shifts
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
