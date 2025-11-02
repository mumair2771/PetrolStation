'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Download, Filter, RefreshCw } from 'lucide-react';
import { formatPKR, formatLiters } from '@/lib/utils';
import { format } from 'date-fns';

type DispensingLog = {
  id: string;
  startTime: string;
  endTime?: string;
  startMeterReading: string;
  endMeterReading?: string;
  litersDispensed?: string;
  pricePerLiter: string;
  totalAmount?: string;
  status: string;
  paymentMethod?: string;
  customerReference?: string;
  notes?: string;
  nozzle: {
    nozzleNumber: string;
    pump: {
      pumpNumber: string;
    };
  };
  fuelType: {
    name: string;
    code: string;
  };
  shift?: {
    shiftType: string;
  };
};

export default function NozzleLogsPage() {
  const [filters, setFilters] = useState(() => {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    return {
      from: sevenDaysAgo.toISOString().split('T')[0],
      to: today.toISOString().split('T')[0],
      nozzleId: '',
      status: 'all',
      fuelType: '',
    };
  });
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['nozzle-dispensing-logs', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.from) params.append('from', filters.from);
      if (filters.to) params.append('to', filters.to);
      if (filters.nozzleId) params.append('nozzleId', filters.nozzleId);
      if (filters.status && filters.status !== 'all') params.append('status', filters.status);
      
      const res = await fetch(`/api/nozzle-dispensing?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch logs');
      const data = await res.json();
      return data.data;
    },
  });

  const logs: DispensingLog[] = data?.logs || [];
  const pagination = data?.pagination || { total: 0 };

  const handleExport = () => {
    // Convert logs to CSV
    const headers = ['Date', 'Time Started', 'Time Ended', 'Nozzle', 'Pump', 'Fuel Type', 'Liters', 'Price/L', 'Total Amount', 'Payment', 'Status'];
    const rows = logs.map(log => [
      format(new Date(log.startTime), 'yyyy-MM-dd'),
      format(new Date(log.startTime), 'HH:mm:ss'),
      log.endTime ? format(new Date(log.endTime), 'HH:mm:ss') : '-',
      log.nozzle.nozzleNumber,
      log.nozzle.pump.pumpNumber,
      log.fuelType.name,
      log.litersDispensed || '-',
      log.pricePerLiter,
      log.totalAmount || '-',
      log.paymentMethod || '-',
      log.status,
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nozzle-logs-${filters.from}-to-${filters.to}.csv`;
    a.click();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
      case 'INCOMPLETE': return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nozzle Dispensing Logs</h1>
          <p className="text-muted-foreground">
            Real-time tracking of fuel dispensing activities
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="mr-2 h-4 w-4" />
            Filters
          </Button>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button onClick={handleExport} disabled={logs.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Liters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatLiters(logs.reduce((sum, log) => sum + Number(log.litersDispensed || 0), 0))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPKR(logs.reduce((sum, log) => sum + Number(log.totalAmount || 0), 0))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {logs.filter(l => l.status === 'IN_PROGRESS').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      {showFilters && (
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-2">
                <Label>From Date</Label>
                <Input
                  type="date"
                  value={filters.from}
                  onChange={(e) => setFilters({ ...filters, from: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>To Date</Label>
                <Input
                  type="date"
                  value={filters.to}
                  onChange={(e) => setFilters({ ...filters, to: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="INCOMPLETE">Incomplete</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={() => {
                  const today = new Date();
                  const sevenDaysAgo = new Date(today);
                  sevenDaysAgo.setDate(today.getDate() - 7);
                  
                  setFilters({
                    from: sevenDaysAgo.toISOString().split('T')[0],
                    to: today.toISOString().split('T')[0],
                    nozzleId: '',
                    status: 'all',
                    fuelType: '',
                  });
                }}>
                  Reset Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Dispensing History</CardTitle>
          <CardDescription>Detailed log of all dispensing activities</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No logs found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2 font-medium">Date & Time</th>
                    <th className="text-left p-2 font-medium">Nozzle</th>
                    <th className="text-left p-2 font-medium">Fuel Type</th>
                    <th className="text-right p-2 font-medium">Start Reading</th>
                    <th className="text-right p-2 font-medium">End Reading</th>
                    <th className="text-right p-2 font-medium">Liters</th>
                    <th className="text-right p-2 font-medium">Price/L</th>
                    <th className="text-right p-2 font-medium">Total</th>
                    <th className="text-center p-2 font-medium">Payment</th>
                    <th className="text-center p-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b hover:bg-slate-50">
                      <td className="p-2">
                        <div className="text-sm">
                          <div>{format(new Date(log.startTime), 'MMM dd, yyyy')}</div>
                          <div className="text-muted-foreground">
                            {format(new Date(log.startTime), 'HH:mm:ss')}
                            {log.endTime && ` - ${format(new Date(log.endTime), 'HH:mm:ss')}`}
                          </div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="text-sm">
                          <div className="font-medium">Nozzle {log.nozzle.nozzleNumber}</div>
                          <div className="text-muted-foreground">Pump {log.nozzle.pump.pumpNumber}</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge variant="outline">{log.fuelType.name}</Badge>
                      </td>
                      <td className="p-2 text-right text-sm">{Number(log.startMeterReading).toFixed(2)}</td>
                      <td className="p-2 text-right text-sm">
                        {log.endMeterReading ? Number(log.endMeterReading).toFixed(2) : '-'}
                      </td>
                      <td className="p-2 text-right text-sm font-medium">
                        {log.litersDispensed ? formatLiters(Number(log.litersDispensed)) : '-'}
                      </td>
                      <td className="p-2 text-right text-sm">{formatPKR(Number(log.pricePerLiter))}</td>
                      <td className="p-2 text-right text-sm font-bold">
                        {log.totalAmount ? formatPKR(Number(log.totalAmount)) : '-'}
                      </td>
                      <td className="p-2 text-center">
                        {log.paymentMethod && (
                          <Badge variant="secondary" className="text-xs">{log.paymentMethod}</Badge>
                        )}
                      </td>
                      <td className="p-2 text-center">
                        <Badge className={getStatusColor(log.status)}>
                          {log.status.replace('_', ' ')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
