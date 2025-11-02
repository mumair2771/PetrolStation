'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building, AlertCircle, Save } from 'lucide-react';
import { toast } from 'sonner';

type StationSettings = {
  id: string;
  lowStockThresholdLiters: string;
  varianceThresholdPercent: string;
  shiftVariancePkrThreshold: string;
  businessDayStartTime: string;
};

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    lowStockThresholdLiters: '500',
    varianceThresholdPercent: '2.00',
    shiftVariancePkrThreshold: '500',
    businessDayStartTime: '00:00',
  });

  // Fetch settings
  const { data: settings, isLoading } = useQuery<StationSettings>({
    queryKey: ['station-settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) throw new Error('Failed to fetch settings');
      const data = await res.json();
      if (data.data) {
        setFormData({
          lowStockThresholdLiters: data.data.lowStockThresholdLiters,
          varianceThresholdPercent: data.data.varianceThresholdPercent,
          shiftVariancePkrThreshold: data.data.shiftVariancePkrThreshold,
          businessDayStartTime: data.data.businessDayStartTime,
        });
      }
      return data.data;
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to update settings' } }));
        throw new Error(error.error?.message || 'Failed to update settings');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['station-settings'] });
      toast.success('Settings updated successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to update settings', { description: error.message });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Configure station settings and thresholds
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            <CardTitle>Station Information</CardTitle>
          </div>
          <CardDescription>Basic station details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Station Name</Label>
              <Input value="Main Station - Karachi" disabled />
            </div>
            <div className="space-y-2">
              <Label>Organization</Label>
              <Input value="Demo Petrol Station Group" disabled />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Contact administrator to update station information
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <CardTitle>Operational Thresholds</CardTitle>
          </div>
          <CardDescription>Configure alerts and limits</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lowStock">Low Stock Threshold (Liters)</Label>
                <Input
                  id="lowStock"
                  type="number"
                  value={formData.lowStockThresholdLiters}
                  onChange={(e) => setFormData({ ...formData, lowStockThresholdLiters: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="variance">Variance Threshold (%)</Label>
                <Input
                  id="variance"
                  type="number"
                  step="0.01"
                  value={formData.varianceThresholdPercent}
                  onChange={(e) => setFormData({ ...formData, varianceThresholdPercent: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cashVariance">Cash Variance Threshold (PKR)</Label>
                <Input
                  id="cashVariance"
                  type="number"
                  value={formData.shiftVariancePkrThreshold}
                  onChange={(e) => setFormData({ ...formData, shiftVariancePkrThreshold: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessDay">Business Day Start Time</Label>
                <Input
                  id="businessDay"
                  type="time"
                  value={formData.businessDayStartTime}
                  onChange={(e) => setFormData({ ...formData, businessDayStartTime: e.target.value })}
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={updateMutation.isPending}>
              <Save className="mr-2 h-4 w-4" />
              {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Version:</span>
              <span className="font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Database:</span>
              <span className="font-medium">PostgreSQL</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Timezone:</span>
              <span className="font-medium">Asia/Karachi (PKT)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
