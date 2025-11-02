'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, TrendingUp, Calculator } from 'lucide-react';
import { toast } from 'sonner';
import { formatPKR, formatLiters } from '@/lib/utils';
import { format } from 'date-fns';

type Sale = {
  id: string;
  transactionAt: string;
  quantitySold: string;
  totalAmount: string;
  paymentMethod: string;
  nozzle?: {
    nozzleNumber: string;
    pump: {
      pumpNumber: string;
    };
  };
  fuelType: {
    name: string;
    code: string;
  };
};

type Nozzle = {
  id: string;
  nozzleNumber: string;
  pump: {
    pumpNumber: string;
  };
  tank: {
    tankNumber: string;
  };
  fuelType: {
    id: string;
    name: string;
  };
};

type Shift = {
  id: string;
  shiftType: string;
  status: string;
};

export default function SalesPage() {
  const queryClient = useQueryClient();
  const [isSaleDialogOpen, setIsSaleDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [saleFormData, setSaleFormData] = useState({
    shiftId: '',
    nozzleId: '',
    fuelTypeId: '',
    openingMeter: '',
    closingMeter: '',
    paymentMethod: 'CASH' as 'CASH' | 'CARD' | 'JAZZCASH' | 'EASYPAISA' | 'BANK',
    paymentReference: '',
    operatorId: '',
    transactionTime: new Date().toTimeString().slice(0, 5),
    shiftStartTime: '08:00',
    shiftEndTime: '20:00',
  });
  const [bulkFormData, setBulkFormData] = useState({
    tankId: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'CASH' as 'CASH' | 'CARD' | 'JAZZCASH' | 'EASYPAISA' | 'BANK',
  });

  // Fetch sales
  const { data: sales, isLoading } = useQuery<Sale[]>({
    queryKey: ['sales'],
    queryFn: async () => {
      const res = await fetch('/api/sales');
      if (!res.ok) throw new Error('Failed to fetch sales');
      const data = await res.json();
      return data.data;
    },
  });

  // Fetch nozzles
  const { data: nozzles } = useQuery<Nozzle[]>({
    queryKey: ['nozzles'],
    queryFn: async () => {
      const res = await fetch('/api/nozzles');
      if (!res.ok) throw new Error('Failed to fetch nozzles');
      const data = await res.json();
      return data.data;
    },
  });

  // Fetch open shifts
  const { data: shifts } = useQuery<Shift[]>({
    queryKey: ['shifts'],
    queryFn: async () => {
      const res = await fetch('/api/shifts?status=OPEN');
      if (!res.ok) throw new Error('Failed to fetch shifts');
      const data = await res.json();
      return data.data;
    },
  });

  // Create sale mutation
  const createSaleMutation = useMutation({
    mutationFn: async (data: typeof saleFormData) => {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to record sale' } }));
        throw new Error(error.error?.message || 'Failed to record sale');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Sale recorded successfully');
      setIsSaleDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error('Failed to record sale', { description: error.message });
    },
  });

  // Bulk sale mutation
  const bulkSaleMutation = useMutation({
    mutationFn: async (data: typeof bulkFormData) => {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch('/api/sales/bulk-from-dip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to create bulk sale' } }));
        throw new Error(error.error?.message || 'Failed to create bulk sale');
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success(`Bulk sale recorded: ${formatLiters(data.data.calculation.quantitySold)} sold`);
      setIsBulkDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error('Failed to create bulk sale', { description: error.message });
    },
  });

  const handleRecordSale = (e: React.FormEvent) => {
    e.preventDefault();
    const dataToSubmit = {
      ...saleFormData,
      shiftId: saleFormData.shiftId === 'none' ? '' : saleFormData.shiftId,
    };
    createSaleMutation.mutate(dataToSubmit);
  };

  const handleBulkSale = (e: React.FormEvent) => {
    e.preventDefault();
    bulkSaleMutation.mutate(bulkFormData);
  };

  const selectedNozzle = nozzles?.find(n => n.id === saleFormData.nozzleId);

  const todaySales = sales?.filter(s => {
    const saleDate = new Date(s.transactionAt).toDateString();
    return saleDate === new Date().toDateString();
  }) || [];

  const todayRevenue = todaySales.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const todayVolume = todaySales.reduce((sum, s) => sum + Number(s.quantitySold), 0);
  const cashSales = todaySales.filter(s => s.paymentMethod === 'CASH').reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const cardSales = todaySales.filter(s => s.paymentMethod === 'CARD').reduce((sum, s) => sum + Number(s.totalAmount), 0);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales</h1>
          <p className="text-muted-foreground">
            Record fuel sales transactions
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setIsBulkDialogOpen(true)} variant="outline">
            <Calculator className="mr-2 h-4 w-4" />
            Bulk from Dip
          </Button>
          <Button onClick={() => setIsSaleDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Record Sale
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Sales</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(todayRevenue)}</div>
            <p className="text-xs text-muted-foreground">{todaySales.length} transactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Volume Sold</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatLiters(todayVolume)}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cash Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(cashSales)}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Card Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPKR(cardSales)}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Sales</CardTitle>
          <CardDescription>Latest transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {sales && sales.length > 0 ? (
            <div className="space-y-3">
              {sales.slice(0, 10).map((sale) => (
                <div key={sale.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{sale.fuelType.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {sale.nozzle ? `Pump ${sale.nozzle.pump.pumpNumber} - Nozzle ${sale.nozzle.nozzleNumber}` : 'Bulk Sale'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(sale.transactionAt), 'PPp')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatPKR(Number(sale.totalAmount))}</p>
                    <p className="text-sm text-muted-foreground">{formatLiters(Number(sale.quantitySold))}</p>
                    <Badge variant="outline">{sale.paymentMethod}</Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-8">
              No sales recorded yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Sale Dialog */}
      <Dialog open={isSaleDialogOpen} onOpenChange={setIsSaleDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Sale</DialogTitle>
            <DialogDescription>Record a fuel sale transaction</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordSale}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="transactionTime">Transaction Time</Label>
                <Input
                  id="transactionTime"
                  type="time"
                  value={saleFormData.transactionTime}
                  onChange={(e) => setSaleFormData({ ...saleFormData, transactionTime: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Time when this sale occurred
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="shift">Shift (Optional)</Label>
                <Select
                  value={saleFormData.shiftId}
                  onValueChange={(value) => setSaleFormData({ ...saleFormData, shiftId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select shift or specify times manually" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Shift - Manual Period</SelectItem>
                    {shifts?.map((shift) => (
                      <SelectItem key={shift.id} value={shift.id}>
                        {shift.shiftType} Shift (Open)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {saleFormData.shiftId === 'none' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="shiftStartTime">Period Start Time</Label>
                    <Input
                      id="shiftStartTime"
                      type="time"
                      value={saleFormData.shiftStartTime}
                      onChange={(e) => setSaleFormData({ ...saleFormData, shiftStartTime: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shiftEndTime">Period End Time</Label>
                    <Input
                      id="shiftEndTime"
                      type="time"
                      value={saleFormData.shiftEndTime}
                      onChange={(e) => setSaleFormData({ ...saleFormData, shiftEndTime: e.target.value })}
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground col-span-2">
                    Specify the time period for dip reading reconciliation (e.g., 08:00 to 20:00)
                  </p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="nozzle">Nozzle</Label>
                <Select
                  value={saleFormData.nozzleId}
                  onValueChange={(value) => {
                    const nozzle = nozzles?.find(n => n.id === value);
                    setSaleFormData({
                      ...saleFormData,
                      nozzleId: value,
                      fuelTypeId: nozzle?.fuelType.id || '',
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select nozzle" />
                  </SelectTrigger>
                  <SelectContent>
                    {nozzles?.map((nozzle) => (
                      <SelectItem key={nozzle.id} value={nozzle.id}>
                        Pump {nozzle.pump.pumpNumber} - Nozzle {nozzle.nozzleNumber} ({nozzle.fuelType.name})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedNozzle && (
                <div className="p-3 bg-slate-50 rounded text-sm">
                  <p><span className="text-muted-foreground">Tank:</span> {selectedNozzle.tank.tankNumber}</p>
                  <p><span className="text-muted-foreground">Fuel:</span> {selectedNozzle.fuelType.name}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="openingMeter">Opening Meter</Label>
                  <Input
                    id="openingMeter"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 1000.00"
                    value={saleFormData.openingMeter}
                    onChange={(e) => setSaleFormData({ ...saleFormData, openingMeter: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="closingMeter">Closing Meter</Label>
                  <Input
                    id="closingMeter"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 1050.00"
                    value={saleFormData.closingMeter}
                    onChange={(e) => setSaleFormData({ ...saleFormData, closingMeter: e.target.value })}
                    required
                  />
                </div>
              </div>
              {saleFormData.openingMeter && saleFormData.closingMeter && (
                <div className="p-3 bg-blue-50 rounded text-sm">
                  <p className="font-medium">Quantity: {formatLiters(Number(saleFormData.closingMeter) - Number(saleFormData.openingMeter))}</p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select
                  value={saleFormData.paymentMethod}
                  onValueChange={(value: any) => setSaleFormData({ ...saleFormData, paymentMethod: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                    <SelectItem value="JAZZCASH">JazzCash</SelectItem>
                    <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
                    <SelectItem value="BANK">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsSaleDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createSaleMutation.isPending}>
                {createSaleMutation.isPending ? 'Recording...' : 'Record Sale'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Sale Dialog */}
      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Sale from Dip Readings</DialogTitle>
            <DialogDescription>Calculate sales from opening and closing dip readings</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBulkSale}>
            <div className="space-y-4 py-4">
              <div className="p-4 bg-blue-50 rounded-lg text-sm">
                <p className="font-medium mb-2">Formula:</p>
                <p>Opening Volume + Purchases - Closing Volume = Sales</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tankId">Tank</Label>
                <Select
                  value={bulkFormData.tankId}
                  onValueChange={(value) => setBulkFormData({ ...bulkFormData, tankId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tank" />
                  </SelectTrigger>
                  <SelectContent>
                    {nozzles?.map((nozzle) => (
                      <SelectItem key={nozzle.tank.tankNumber} value={nozzle.id}>
                        {nozzle.tank.tankNumber} - {nozzle.fuelType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={bulkFormData.date}
                  onChange={(e) => setBulkFormData({ ...bulkFormData, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bulkPaymentMethod">Payment Method</Label>
                <Select
                  value={bulkFormData.paymentMethod}
                  onValueChange={(value: any) => setBulkFormData({ ...bulkFormData, paymentMethod: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                    <SelectItem value="JAZZCASH">JazzCash</SelectItem>
                    <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
                    <SelectItem value="BANK">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsBulkDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={bulkSaleMutation.isPending}>
                {bulkSaleMutation.isPending ? 'Calculating...' : 'Create Bulk Sale'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
