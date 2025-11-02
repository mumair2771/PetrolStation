'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Gauge, Activity, AlertCircle, ArrowRight } from 'lucide-react';
import { formatPKR, formatLiters } from '@/lib/utils';
import Link from 'next/link';

type NozzleStatus = 'IDLE' | 'ACTIVE' | 'ERROR' | 'DISCONNECTED';

type NozzleSummaryData = {
  nozzles: Array<{
    id: string;
    nozzleNumber: string;
    pumpNumber: string;
    fuelType: string;
    status: NozzleStatus;
  }>;
  statusCounts: {
    total: number;
    active: number;
    idle: number;
    error: number;
    disconnected: number;
  };
  todayStats: {
    totalLiters: number;
    totalSales: number;
    transactionCount: number;
  };
  activeDispensingLogs: Array<{
    id: string;
    startTime: string;
    nozzle: {
      nozzleNumber: string;
      pump: {
        pumpNumber: string;
      };
    };
    fuelType: {
      name: string;
    };
  }>;
};

export function NozzleSummaryPanel() {
  const { data, isLoading } = useQuery<{ data: NozzleSummaryData }>({
    queryKey: ['nozzle-summary'],
    queryFn: async () => {
      const res = await fetch('/api/nozzle-dispensing/summary');
      if (!res.ok) throw new Error('Failed to fetch nozzle summary');
      return res.json();
    },
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
  });

  const summary = data?.data;

  const getStatusColor = (status: NozzleStatus) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-500';
      case 'IDLE': return 'bg-gray-400';
      case 'ERROR': return 'bg-red-500';
      case 'DISCONNECTED': return 'bg-orange-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusLabel = (status: NozzleStatus) => {
    switch (status) {
      case 'ACTIVE': return 'Active';
      case 'IDLE': return 'Idle';
      case 'ERROR': return 'Error';
      case 'DISCONNECTED': return 'Offline';
      default: return status;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-5 w-5" />
            Nozzle Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  if (!summary) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="h-5 w-5" />
              Nozzle Dispensing Status
            </CardTitle>
            <CardDescription>Real-time monitoring of fuel dispensing</CardDescription>
          </div>
          <Link href="/dashboard/nozzle-logs">
            <Button variant="outline" size="sm">
              View All Logs
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold">{summary.statusCounts.total}</div>
            <div className="text-xs text-muted-foreground">Total Nozzles</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{summary.statusCounts.active}</div>
            <div className="text-xs text-muted-foreground">Active</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-600">{summary.statusCounts.idle}</div>
            <div className="text-xs text-muted-foreground">Idle</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{summary.statusCounts.error}</div>
            <div className="text-xs text-muted-foreground">Error</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">{summary.statusCounts.disconnected}</div>
            <div className="text-xs text-muted-foreground">Offline</div>
          </div>
        </div>

        {/* Today's Stats */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-lg">
          <div>
            <div className="text-sm text-muted-foreground">Today's Liters</div>
            <div className="text-xl font-bold">{formatLiters(summary.todayStats.totalLiters)}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Today's Sales</div>
            <div className="text-xl font-bold">{formatPKR(summary.todayStats.totalSales)}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Transactions</div>
            <div className="text-xl font-bold">{summary.todayStats.transactionCount}</div>
          </div>
        </div>

        {/* Active Dispensing */}
        {summary.activeDispensingLogs.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-green-600" />
              <h3 className="font-semibold">Active Dispensing</h3>
            </div>
            <div className="space-y-2">
              {summary.activeDispensingLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg bg-green-50">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                    <div>
                      <div className="font-medium text-sm">
                        Pump {log.nozzle.pump.pumpNumber} - Nozzle {log.nozzle.nozzleNumber}
                      </div>
                      <div className="text-xs text-muted-foreground">{log.fuelType.name}</div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    Dispensing
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nozzle Grid */}
        <div>
          <h3 className="font-semibold mb-3">All Nozzles</h3>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
            {summary.nozzles.map((nozzle) => (
              <div
                key={nozzle.id}
                className="relative group cursor-pointer"
                title={`Pump ${nozzle.pumpNumber} - Nozzle ${nozzle.nozzleNumber}\n${nozzle.fuelType}\nStatus: ${getStatusLabel(nozzle.status)}`}
              >
                <div className={`h-12 w-12 rounded-full ${getStatusColor(nozzle.status)} flex items-center justify-center text-white font-bold text-xs shadow-md transition-transform group-hover:scale-110`}>
                  {nozzle.nozzleNumber}
                </div>
                <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-center whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                  P{nozzle.pumpNumber}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-green-500" />
              <span>Active</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-gray-400" />
              <span>Idle</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-500" />
              <span>Error</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-orange-500" />
              <span>Offline</span>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {(summary.statusCounts.error > 0 || summary.statusCounts.disconnected > 0) && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-800">
              <AlertCircle className="h-4 w-4" />
              <span className="font-semibold">Attention Required</span>
            </div>
            <p className="text-sm text-red-700 mt-1">
              {summary.statusCounts.error > 0 && `${summary.statusCounts.error} nozzle(s) reporting errors. `}
              {summary.statusCounts.disconnected > 0 && `${summary.statusCounts.disconnected} nozzle(s) offline.`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
