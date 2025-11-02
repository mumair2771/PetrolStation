'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import { formatPKR } from '@/lib/utils';
import { format } from 'date-fns';

type FuelPrice = {
  id: string;
  price: string;
  effectiveAt: string;
  reason?: string;
  sourceRef?: string;
  createdAt: string;
  fuelType: {
    id: string;
    name: string;
    code: string;
  };
};

type FuelType = {
  id: string;
  name: string;
  code: string;
};

export default function FuelPricesPage() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    fuelTypeId: '',
    price: '',
    effectiveAt: new Date().toISOString().slice(0, 16),
    reason: '',
    sourceRef: '',
  });

  // Fetch current prices
  const { data: currentPrices, isLoading: currentLoading } = useQuery<FuelPrice[]>({
    queryKey: ['fuel-prices', 'current'],
    queryFn: async () => {
      const res = await fetch('/api/fuel-prices?current=true');
      if (!res.ok) throw new Error('Failed to fetch current prices');
      const data = await res.json();
      return data.data;
    },
  });

  // Fetch price history
  const { data: priceHistory } = useQuery<FuelPrice[]>({
    queryKey: ['fuel-prices', 'history'],
    queryFn: async () => {
      const res = await fetch('/api/fuel-prices');
      if (!res.ok) throw new Error('Failed to fetch price history');
      const data = await res.json();
      return data.data;
    },
  });

  // Fetch fuel types
  const { data: fuelTypes } = useQuery<FuelType[]>({
    queryKey: ['fuel-types'],
    queryFn: async () => {
      const res = await fetch('/api/fuel-types');
      if (!res.ok) throw new Error('Failed to fetch fuel types');
      const data = await res.json();
      return data.data;
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/fuel-prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, stationId: null }), // Station will be resolved from session
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to create fuel price' } }));
        throw new Error(error.error?.message || 'Failed to create fuel price');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-prices'] });
      toast.success('Fuel price created successfully');
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to create fuel price', { description: error.message });
    },
  });

  const handleOpenDialog = () => {
    setFormData({
      fuelTypeId: '',
      price: '',
      effectiveAt: new Date().toISOString().slice(0, 16),
      reason: '',
      sourceRef: '',
    });
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  // Calculate price change
  const getPriceChange = (fuelTypeId: string) => {
    const history = priceHistory?.filter((p) => p.fuelType.id === fuelTypeId) || [];
    if (history.length < 2) return null;
    
    const current = parseFloat(history[0].price);
    const previous = parseFloat(history[1].price);
    const change = current - previous;
    const percentChange = (change / previous) * 100;
    
    return { change, percentChange };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fuel Prices</h1>
          <p className="text-muted-foreground">
            Manage fuel pricing with OGRA notifications
          </p>
        </div>
        <Button onClick={handleOpenDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Price
        </Button>
      </div>

      {/* Current Prices */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Current Prices</h2>
        {currentLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {currentPrices?.map((price) => {
              const priceChange = getPriceChange(price.fuelType.id);
              return (
                <Card key={price.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-green-600" />
                        <CardTitle>{price.fuelType.name}</CardTitle>
                      </div>
                      <Badge>{price.fuelType.code}</Badge>
                    </div>
                    <CardDescription>
                      Effective: {format(new Date(price.effectiveAt), 'PPp')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-3xl font-bold">
                        {formatPKR(parseFloat(price.price))}
                        <span className="text-sm text-muted-foreground font-normal">/L</span>
                      </div>
                      {priceChange && (
                        <div className={`flex items-center gap-1 text-sm ${priceChange.change >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {priceChange.change >= 0 ? (
                            <TrendingUp className="h-4 w-4" />
                          ) : (
                            <TrendingDown className="h-4 w-4" />
                          )}
                          <span>
                            {priceChange.change >= 0 ? '+' : ''}
                            {formatPKR(priceChange.change)} ({priceChange.percentChange.toFixed(2)}%)
                          </span>
                        </div>
                      )}
                      {price.reason && (
                        <div className="text-xs text-muted-foreground">
                          <strong>Reason:</strong> {price.reason}
                        </div>
                      )}
                      {price.sourceRef && (
                        <div className="text-xs text-muted-foreground">
                          <strong>Ref:</strong> {price.sourceRef}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Price History */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Price History</h2>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">Fuel Type</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Price</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Effective Date</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Reason</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {priceHistory?.map((price) => (
                    <tr key={price.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{price.fuelType.name}</span>
                          <Badge variant="outline" className="text-xs">{price.fuelType.code}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatPKR(parseFloat(price.price))}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {format(new Date(price.effectiveAt), 'PPp')}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {price.reason || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {price.sourceRef || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Fuel Price</DialogTitle>
            <DialogDescription>
              Set a new fuel price with effective date
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="fuelTypeId">Fuel Type</Label>
                <Select
                  value={formData.fuelTypeId}
                  onValueChange={(value) => setFormData({ ...formData, fuelTypeId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select fuel type" />
                  </SelectTrigger>
                  <SelectContent>
                    {fuelTypes?.map((ft) => (
                      <SelectItem key={ft.id} value={ft.id}>
                        {ft.name} ({ft.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price (PKR per Liter)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  placeholder="e.g., 289.50"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="effectiveAt">Effective Date & Time</Label>
                <Input
                  id="effectiveAt"
                  type="datetime-local"
                  value={formData.effectiveAt}
                  onChange={(e) => setFormData({ ...formData, effectiveAt: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason (Optional)</Label>
                <Textarea
                  id="reason"
                  placeholder="e.g., OGRA Notification"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sourceRef">Reference (Optional)</Label>
                <Input
                  id="sourceRef"
                  placeholder="e.g., OGRA-2024-10-15"
                  value={formData.sourceRef}
                  onChange={(e) => setFormData({ ...formData, sourceRef: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
