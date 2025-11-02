'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Gauge, Activity, AlertCircle, RefreshCw, Search, TrendingUp, Droplet, DollarSign, Clock } from 'lucide-react';
import { formatPKR, formatLiters } from '@/lib/utils';
import { format } from 'date-fns';

type NozzleStatus = 'IDLE' | 'ACTIVE' | 'ERROR' | 'DISCONNECTED';

type NozzleMetrics = {
  id: string;
  nozzleNumber: string;
  pumpId: string;
  pumpNumber: string;
  pumpLocation: string | null;
  fuelTypeId: string;
  fuelTypeName: string;
  fuelTypeCode: string;
  tankId: string;
  tankNumber: string;
  status: NozzleStatus;
  isActive: boolean;
  lastCalibrationDate: string | null;
  metrics: {
    totalLitersToday: number;
    totalSalesToday: number;
    transactionCountToday: number;
    lastDispenseTime: string | null;
    activeDispensing: {
      id: string;
      startTime: string;
      startMeterReading: string;
      pricePerLiter: string;
    } | null;
  };
};

type Summary = {
  totalNozzles: number;
  activeCount: number;
  idleCount: number;
  errorCount: number;
  disconnectedCount: number;
  totalLitersToday: number;
  totalSalesToday: number;
  totalTransactionsToday: number;
};

export default function NozzleStatusDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [fuelTypeFilter, setFuelTypeFilter] = useState('all');
  const [pumpFilter, setPumpFilter] = useState('all');
  const [selectedNozzle, setSelectedNozzle] = useState<NozzleMetrics | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['nozzles-status', fuelTypeFilter, pumpFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (fuelTypeFilter && fuelTypeFilter !== 'all') params.append('fuelTypeId', fuelTypeFilter);
      if (pumpFilter && pumpFilter !== 'all') params.append('pumpId', pumpFilter);
      
      const res = await fetch(`/api/nozzles/status?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch nozzle status');
      const data = await res.json();
      return data.data;
    },
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const nozzles: NozzleMetrics[] = data?.nozzles || [];
  const summary: Summary = data?.summary || {
    totalNozzles: 0,
    activeCount: 0,
    idleCount: 0,
    errorCount: 0,
    disconnectedCount: 0,
    totalLitersToday: 0,
    totalSalesToday: 0,
    totalTransactionsToday: 0,
  };

  // Filter nozzles by search query
  const filteredNozzles = nozzles.filter(nozzle => {
    const searchLower = searchQuery.toLowerCase();
    return (
      nozzle.nozzleNumber.toLowerCase().includes(searchLower) ||
      nozzle.pumpNumber.toLowerCase().includes(searchLower) ||
      nozzle.fuelTypeName.toLowerCase().includes(searchLower)
    );
  });

  // Get unique fuel types and pumps for filters
  const uniqueFuelTypes = Array.from(new Set(nozzles.map(n => n.fuelTypeId)))
    .map(id => nozzles.find(n => n.fuelTypeId === id))
    .filter(Boolean);

  const uniquePumps = Array.from(new Set(nozzles.map(n => n.pumpId)))
    .map(id => nozzles.find(n => n.pumpId === id))
    .filter(Boolean);

  const getStatusColor = (status: NozzleStatus) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-500';
      case 'IDLE': return 'bg-gray-400';
      case 'ERROR': return 'bg-red-500';
      case 'DISCONNECTED': return 'bg-orange-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusBadge = (status: NozzleStatus) => {
    const colors = {
      ACTIVE: 'bg-green-100 text-green-800 border-green-300',
      IDLE: 'bg-gray-100 text-gray-800 border-gray-300',
      ERROR: 'bg-red-100 text-red-800 border-red-300',
      DISCONNECTED: 'bg-orange-100 text-orange-800 border-orange-300',
    };
    return colors[status] || colors.IDLE;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nozzle Status Dashboard</h1>
          <p className="text-muted-foreground">
            Real-time monitoring of individual nozzle performance
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Bar */}
      <div className="grid gap-4 md:grid-cols-4 lg:grid-cols-8">
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Nozzles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalNozzles}</div>
            <div className="flex gap-2 mt-2 text-xs">
              <span className="text-green-600">🟢 {summary.activeCount}</span>
              <span className="text-gray-600">⚪ {summary.idleCount}</span>
              <span className="text-red-600">🔴 {summary.errorCount}</span>
              <span className="text-orange-600">🟠 {summary.disconnectedCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Droplet className="h-4 w-4" />
              Total Liters (Today)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatLiters(summary.totalLitersToday)}</div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Sales (Today)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(summary.totalSalesToday)}</div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Transactions (Today)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalTransactionsToday}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search nozzle, pump, fuel type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={fuelTypeFilter} onValueChange={setFuelTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Fuel Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Fuel Types</SelectItem>
                {uniqueFuelTypes.map((ft) => ft && (
                  <SelectItem key={ft.fuelTypeId} value={ft.fuelTypeId}>
                    {ft.fuelTypeName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={pumpFilter} onValueChange={setPumpFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Pumps" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pumps</SelectItem>
                {uniquePumps.map((p) => p && (
                  <SelectItem key={p.pumpId} value={p.pumpId}>
                    Pump {p.pumpNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Nozzle Cards Grid */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading nozzles...</div>
      ) : filteredNozzles.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No nozzles found. {searchQuery && 'Try adjusting your search.'}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredNozzles.map((nozzle) => (
            <Card
              key={nozzle.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setSelectedNozzle(nozzle)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">Nozzle {nozzle.nozzleNumber}</CardTitle>
                    <CardDescription>Pump {nozzle.pumpNumber}</CardDescription>
                  </div>
                  <div className={`h-3 w-3 rounded-full ${getStatusColor(nozzle.status)} ${nozzle.status === 'ACTIVE' ? 'animate-pulse' : ''}`} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Fuel Type</span>
                  <Badge variant="outline">{nozzle.fuelTypeName}</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge className={getStatusBadge(nozzle.status)}>
                    {nozzle.status}
                  </Badge>
                </div>

                <div className="pt-3 border-t space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Total Liters</span>
                    <span className="text-sm font-semibold">{formatLiters(nozzle.metrics.totalLitersToday)}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Total Sales</span>
                    <span className="text-sm font-semibold">{formatPKR(nozzle.metrics.totalSalesToday)}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Transactions</span>
                    <span className="text-sm font-semibold">{nozzle.metrics.transactionCountToday}</span>
                  </div>

                  {nozzle.metrics.lastDispenseTime && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground pt-2">
                      <Clock className="h-3 w-3" />
                      <span>Last: {format(new Date(nozzle.metrics.lastDispenseTime), 'HH:mm')}</span>
                    </div>
                  )}

                  {nozzle.metrics.activeDispensing && (
                    <div className="pt-2 border-t">
                      <div className="flex items-center gap-2 text-xs text-green-600">
                        <Activity className="h-3 w-3 animate-pulse" />
                        <span>Dispensing in progress...</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Nozzle Detail Modal */}
      <NozzleDetailModal
        nozzle={selectedNozzle}
        onClose={() => setSelectedNozzle(null)}
      />
    </div>
  );
}

function NozzleDetailModal({ nozzle, onClose }: { nozzle: NozzleMetrics | null; onClose: () => void }) {
  const { data: recentLogs } = useQuery({
    queryKey: ['nozzle-recent-logs', nozzle?.id],
    queryFn: async () => {
      if (!nozzle) return [];
      const res = await fetch(`/api/nozzle-dispensing?nozzleId=${nozzle.id}&limit=10`);
      if (!res.ok) throw new Error('Failed to fetch logs');
      const data = await res.json();
      return data.data.logs;
    },
    enabled: !!nozzle,
  });

  if (!nozzle) return null;

  return (
    <Dialog open={!!nozzle} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span>Nozzle {nozzle.nozzleNumber} Details</span>
            <Badge className={`${nozzle.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
              {nozzle.status}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Pump {nozzle.pumpNumber} • {nozzle.fuelTypeName} • Tank {nozzle.tankNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Today's Metrics */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Total Liters (Today)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatLiters(nozzle.metrics.totalLitersToday)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Total Sales (Today)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatPKR(nozzle.metrics.totalSalesToday)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Transactions (Today)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{nozzle.metrics.transactionCountToday}</div>
              </CardContent>
            </Card>
          </div>

          {/* Active Dispensing */}
          {nozzle.metrics.activeDispensing && (
            <Card className="border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4 text-green-600 animate-pulse" />
                  Active Dispensing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Started:</span>
                  <span className="font-medium">
                    {format(new Date(nozzle.metrics.activeDispensing.startTime), 'HH:mm:ss')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Start Reading:</span>
                  <span className="font-medium">{Number(nozzle.metrics.activeDispensing.startMeterReading).toFixed(2)} L</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price/Liter:</span>
                  <span className="font-medium">{formatPKR(Number(nozzle.metrics.activeDispensing.pricePerLiter))}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Transactions */}
          <div>
            <h3 className="font-semibold mb-3">Recent Transactions (Last 10)</h3>
            {recentLogs && recentLogs.length > 0 ? (
              <div className="space-y-2">
                {recentLogs.map((log: any) => (
                  <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="text-sm font-medium">
                        {format(new Date(log.startTime), 'MMM dd, HH:mm')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {log.litersDispensed ? `${formatLiters(Number(log.litersDispensed))}` : 'In Progress'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold">
                        {log.totalAmount ? formatPKR(Number(log.totalAmount)) : '-'}
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {log.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No recent transactions</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
