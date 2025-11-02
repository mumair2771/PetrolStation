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
import { Plus, Droplet } from 'lucide-react';
import { toast } from 'sonner';
import { formatLiters } from '@/lib/utils';
import { format } from 'date-fns';

type DipReading = {
  id: string;
  readingDate: string;
  readingTime: string;
  readingType: 'OPENING' | 'CLOSING';
  dipReadingCm: string;
  calculatedVolumeLiters: string;
  temperatureC?: string;
  waterLevelCm?: string;
  notes?: string;
  tank: {
    tankNumber: string;
    fuelType: {
      name: string;
    };
  };
};

type Tank = {
  id: string;
  tankNumber: string;
  fuelType: {
    id: string;
    name: string;
  };
};

export default function DipReadingsPage() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    tankId: '',
    readingDate: new Date().toISOString().split('T')[0],
    readingTime: new Date().toTimeString().slice(0, 5),
    readingType: 'OPENING' as 'OPENING' | 'CLOSING',
    dipReadingCm: '',
    temperatureC: '',
    waterLevelCm: '',
    notes: '',
  });

  // Fetch dip readings
  const { data: dipReadings, isLoading } = useQuery<DipReading[]>({
    queryKey: ['dip-readings'],
    queryFn: async () => {
      const res = await fetch('/api/dip-readings');
      if (!res.ok) throw new Error('Failed to fetch dip readings');
      const data = await res.json();
      return data.data;
    },
  });

  // Fetch tanks
  const { data: tanks } = useQuery<Tank[]>({
    queryKey: ['tanks'],
    queryFn: async () => {
      const res = await fetch('/api/tanks');
      if (!res.ok) throw new Error('Failed to fetch tanks');
      const data = await res.json();
      return data.data;
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/dip-readings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to create dip reading' } }));
        throw new Error(error.error?.message || 'Failed to create dip reading');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dip-readings'] });
      toast.success('Dip reading recorded successfully');
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to record dip reading', { description: error.message });
    },
  });

  const handleOpenDialog = () => {
    setFormData({
      tankId: '',
      readingDate: new Date().toISOString().split('T')[0],
      readingTime: new Date().toTimeString().slice(0, 5),
      readingType: 'OPENING',
      dipReadingCm: '',
      temperatureC: '',
      waterLevelCm: '',
      notes: '',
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dip Readings</h1>
          <p className="text-muted-foreground">
            Record daily tank dip readings for inventory tracking
          </p>
        </div>
        <Button onClick={handleOpenDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Record Reading
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12">Loading...</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Recent Dip Readings</CardTitle>
            <CardDescription>Tank level measurements</CardDescription>
          </CardHeader>
          <CardContent>
            {dipReadings && dipReadings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium">Date & Time</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Tank</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Type</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Dip (cm)</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Volume</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Temp (°C)</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dipReadings.map((reading) => (
                      <tr key={reading.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-sm">
                          {format(new Date(reading.readingDate), 'MMM dd, yyyy')} {reading.readingTime}
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-sm">{reading.tank.tankNumber}</p>
                            <p className="text-xs text-muted-foreground">{reading.tank.fuelType.name}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={reading.readingType === 'OPENING' ? 'default' : 'secondary'}>
                            {reading.readingType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm font-medium">{reading.dipReadingCm} cm</td>
                        <td className="px-4 py-3 text-sm">{formatLiters(parseFloat(reading.calculatedVolumeLiters))}</td>
                        <td className="px-4 py-3 text-sm">{reading.temperatureC || '-'}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{reading.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-8">
                No dip readings recorded yet
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Dip Reading</DialogTitle>
            <DialogDescription>
              Measure and record tank dip reading
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="tankId">Tank</Label>
                <Select
                  value={formData.tankId}
                  onValueChange={(value) => setFormData({ ...formData, tankId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tank" />
                  </SelectTrigger>
                  <SelectContent>
                    {tanks?.map((tank) => (
                      <SelectItem key={tank.id} value={tank.id}>
                        {tank.tankNumber} - {tank.fuelType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="readingDate">Date</Label>
                  <Input
                    id="readingDate"
                    type="date"
                    value={formData.readingDate}
                    onChange={(e) => setFormData({ ...formData, readingDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="readingTime">Time</Label>
                  <Input
                    id="readingTime"
                    type="time"
                    value={formData.readingTime}
                    onChange={(e) => setFormData({ ...formData, readingTime: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="readingType">Reading Type</Label>
                <Select
                  value={formData.readingType}
                  onValueChange={(value: 'OPENING' | 'CLOSING') =>
                    setFormData({ ...formData, readingType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPENING">Opening</SelectItem>
                    <SelectItem value="CLOSING">Closing</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dipReadingCm">Dip Reading (cm)</Label>
                <Input
                  id="dipReadingCm"
                  type="number"
                  step="0.1"
                  placeholder="e.g., 150.5"
                  value={formData.dipReadingCm}
                  onChange={(e) => setFormData({ ...formData, dipReadingCm: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="temperatureC">Temperature (°C)</Label>
                  <Input
                    id="temperatureC"
                    type="number"
                    step="0.1"
                    placeholder="Optional"
                    value={formData.temperatureC}
                    onChange={(e) => setFormData({ ...formData, temperatureC: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="waterLevelCm">Water Level (cm)</Label>
                  <Input
                    id="waterLevelCm"
                    type="number"
                    step="0.1"
                    placeholder="Optional"
                    value={formData.waterLevelCm}
                    onChange={(e) => setFormData({ ...formData, waterLevelCm: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any observations..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Record
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
