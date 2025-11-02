'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp, TrendingDown, DollarSign, Droplet, Calendar, BarChart3, Gauge } from 'lucide-react';
import { formatPKR, formatLiters } from '@/lib/utils';
import { format, subDays, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

type SalesReport = {
  totalRevenue: number;
  totalVolume: number;
  transactionCount: number;
  byFuelType: Array<{
    fuelType: string;
    revenue: number;
    volume: number;
    count: number;
  }>;
  byPaymentMethod: Array<{
    method: string;
    amount: number;
    count: number;
  }>;
  dailyBreakdown?: Array<{
    date: string;
    revenue: number;
    volume: number;
  }>;
};

export default function ReportsPage() {
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'custom'>('month');
  const [customFrom, setCustomFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customTo, setCustomTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  const getDateRange = () => {
    const now = new Date();
    switch (period) {
      case 'today':
        return { from: format(now, 'yyyy-MM-dd'), to: format(now, 'yyyy-MM-dd') };
      case 'week':
        return { 
          from: format(startOfWeek(now), 'yyyy-MM-dd'), 
          to: format(endOfWeek(now), 'yyyy-MM-dd') 
        };
      case 'month':
        return { 
          from: format(startOfMonth(now), 'yyyy-MM-dd'), 
          to: format(endOfMonth(now), 'yyyy-MM-dd') 
        };
      case 'custom':
        return { from: customFrom, to: customTo };
      default:
        return { from: format(now, 'yyyy-MM-dd'), to: format(now, 'yyyy-MM-dd') };
    }
  };

  const dateRange = getDateRange();

  // Fetch sales report
  const { data: report, isLoading } = useQuery<SalesReport>({
    queryKey: ['sales-report', dateRange.from, dateRange.to],
    queryFn: async () => {
      const res = await fetch(`/api/reports/sales?from=${dateRange.from}&to=${dateRange.to}`);
      if (!res.ok) throw new Error('Failed to fetch report');
      const data = await res.json();
      return data.data;
    },
  });

  // Calculate comparison with previous period
  const getPreviousPeriod = () => {
    const days = Math.ceil((new Date(dateRange.to).getTime() - new Date(dateRange.from).getTime()) / (1000 * 60 * 60 * 24));
    return {
      from: format(subDays(new Date(dateRange.from), days), 'yyyy-MM-dd'),
      to: format(subDays(new Date(dateRange.to), days), 'yyyy-MM-dd'),
    };
  };

  const previousPeriod = getPreviousPeriod();

  const { data: previousReport } = useQuery<SalesReport>({
    queryKey: ['sales-report-previous', previousPeriod.from, previousPeriod.to],
    queryFn: async () => {
      const res = await fetch(`/api/reports/sales?from=${previousPeriod.from}&to=${previousPeriod.to}`);
      if (!res.ok) throw new Error('Failed to fetch previous report');
      const data = await res.json();
      return data.data;
    },
  });

  const revenueChange = previousReport 
    ? ((report?.totalRevenue || 0) - previousReport.totalRevenue) / previousReport.totalRevenue * 100
    : 0;

  const volumeChange = previousReport
    ? ((report?.totalVolume || 0) - previousReport.totalVolume) / previousReport.totalVolume * 100
    : 0;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Generate and export various reports
        </p>
      </div>

      {/* Period Selector */}
      <div className="flex gap-4 items-end">
        <div className="flex-1">
          <label className="text-sm font-medium mb-2 block">Period</label>
          <Select value={period} onValueChange={(value: any) => setPeriod(value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {period === 'custom' && (
          <>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">From</label>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">To</label>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
          </>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(report?.totalRevenue || 0)}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {revenueChange > 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 text-green-600" />
                  <span className="text-green-600">+{revenueChange.toFixed(1)}%</span>
                </>
              ) : revenueChange < 0 ? (
                <>
                  <TrendingDown className="h-3 w-3 text-red-600" />
                  <span className="text-red-600">{revenueChange.toFixed(1)}%</span>
                </>
              ) : (
                <span>No change</span>
              )}
              {' '}from previous period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Volume Sold</CardTitle>
            <Droplet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatLiters(report?.totalVolume || 0)}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {volumeChange > 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 text-green-600" />
                  <span className="text-green-600">+{volumeChange.toFixed(1)}%</span>
                </>
              ) : volumeChange < 0 ? (
                <>
                  <TrendingDown className="h-3 w-3 text-red-600" />
                  <span className="text-red-600">{volumeChange.toFixed(1)}%</span>
                </>
              ) : (
                <span>No change</span>
              )}
              {' '}from previous period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{report?.transactionCount || 0}</div>
            <p className="text-xs text-muted-foreground">Total sales</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Transaction</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPKR((report?.totalRevenue || 0) / (report?.transactionCount || 1))}
            </div>
            <p className="text-xs text-muted-foreground">Per sale</p>
          </CardContent>
        </Card>
      </div>

      {/* Report Type Tabs */}
      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales">Sales Report</TabsTrigger>
          <TabsTrigger value="nozzle">Nozzle Dispensing</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          {/* Breakdown Tables */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Sales by Fuel Type</CardTitle>
                <CardDescription>Revenue and volume breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                {report?.byFuelType && report.byFuelType.length > 0 ? (
                  <div className="space-y-3">
                    {report.byFuelType.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{item.fuelType}</p>
                          <p className="text-sm text-muted-foreground">{item.count} transactions</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatPKR(item.revenue)}</p>
                          <p className="text-sm text-muted-foreground">{formatLiters(item.volume)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sales by Payment Method</CardTitle>
                <CardDescription>Payment breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                {report?.byPaymentMethod && report.byPaymentMethod.length > 0 ? (
                  <div className="space-y-3">
                    {report.byPaymentMethod.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{item.method}</p>
                          <p className="text-sm text-muted-foreground">{item.count} transactions</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatPKR(item.amount)}</p>
                          <p className="text-sm text-muted-foreground">
                            {((item.amount / (report.totalRevenue || 1)) * 100).toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="nozzle">
          <NozzleDispensingReport dateRange={dateRange} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function NozzleDispensingReport({ dateRange }: { dateRange: { from: string; to: string } }) {
  const { data: nozzleReport } = useQuery({
    queryKey: ['nozzle-dispensing-report', dateRange.from, dateRange.to],
    queryFn: async () => {
      const res = await fetch(`/api/reports/nozzle-dispensing?from=${dateRange.from}&to=${dateRange.to}`);
      if (!res.ok) throw new Error('Failed to fetch nozzle report');
      const data = await res.json();
      return data.data;
    },
  });

  return (
    <div className="space-y-4">
      {/* Nozzle Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Gauge className="h-4 w-4" />
              Total Liters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatLiters(nozzleReport?.totalLiters || 0)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(nozzleReport?.totalRevenue || 0)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{nozzleReport?.transactionCount || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Transaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(nozzleReport?.averageTransaction || 0)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Performance by Nozzle */}
      <Card>
        <CardHeader>
          <CardTitle>Performance by Nozzle</CardTitle>
          <CardDescription>Top performing nozzles</CardDescription>
        </CardHeader>
        <CardContent>
          {nozzleReport?.byNozzle && nozzleReport.byNozzle.length > 0 ? (
            <div className="space-y-3">
              {nozzleReport.byNozzle.slice(0, 10).map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">Pump {item.pumpNumber} - Nozzle {item.nozzleNumber}</p>
                    <p className="text-sm text-muted-foreground">{item.count} transactions</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatPKR(item.revenue)}</p>
                    <p className="text-sm text-muted-foreground">{formatLiters(item.liters)}</p>
                    <p className="text-xs text-muted-foreground">Avg: {formatLiters(item.averageLiters)}/txn</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
          )}
        </CardContent>
      </Card>

      {/* Breakdown by Fuel Type and Payment */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>By Fuel Type</CardTitle>
          </CardHeader>
          <CardContent>
            {nozzleReport?.byFuelType && nozzleReport.byFuelType.length > 0 ? (
              <div className="space-y-3">
                {nozzleReport.byFuelType.map((item: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{item.fuelType}</p>
                      <p className="text-sm text-muted-foreground">{item.count} dispensing events</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatPKR(item.revenue)}</p>
                      <p className="text-sm text-muted-foreground">{formatLiters(item.liters)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            {nozzleReport?.byPaymentMethod && nozzleReport.byPaymentMethod.length > 0 ? (
              <div className="space-y-3">
                {nozzleReport.byPaymentMethod.map((item: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{item.method}</p>
                      <p className="text-sm text-muted-foreground">{item.count} transactions</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatPKR(item.amount)}</p>
                      <p className="text-sm text-muted-foreground">
                        {((item.amount / (nozzleReport.totalRevenue || 1)) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Peak Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Dispensing by Hour</CardTitle>
          <CardDescription>Peak hours analysis</CardDescription>
        </CardHeader>
        <CardContent>
          {nozzleReport?.byHour && nozzleReport.byHour.length > 0 ? (
            <div className="space-y-2">
              {nozzleReport.byHour.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="w-16 text-sm font-medium">{item.hour}:00</div>
                  <div className="flex-1">
                    <div className="h-8 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 flex items-center justify-end px-2 text-xs text-white font-medium"
                        style={{ 
                          width: `${(item.revenue / Math.max(...nozzleReport.byHour.map((h: any) => h.revenue))) * 100}%`,
                          minWidth: item.count > 0 ? '40px' : '0'
                        }}
                      >
                        {item.count > 0 && `${item.count} txn`}
                      </div>
                    </div>
                  </div>
                  <div className="w-24 text-right text-sm font-medium">{formatPKR(item.revenue)}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
