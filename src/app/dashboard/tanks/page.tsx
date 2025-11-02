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
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Edit, Trash2, Container, Upload, Download } from 'lucide-react';
import { toast } from 'sonner';
import { formatLiters } from '@/lib/utils';

type Tank = {
  id: string;
  tankNumber: string;
  capacityLiters: string;
  minimumThresholdLiters: string;
  isActive: boolean;
  fuelType: {
    id: string;
    name: string;
    code: string;
  };
  _count: {
    calibrationPoints: number;
  };
};

type FuelType = {
  id: string;
  name: string;
  code: string;
};

export default function TanksPage() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCalibrationDialogOpen, setIsCalibrationDialogOpen] = useState(false);
  const [editingTank, setEditingTank] = useState<Tank | null>(null);
  const [selectedTankForCalibration, setSelectedTankForCalibration] = useState<string | null>(null);
  const [calibrationData, setCalibrationData] = useState('');
  const [formData, setFormData] = useState({
    tankNumber: '',
    fuelTypeId: '',
    capacityLiters: '',
    minimumThresholdLiters: '',
    installationDate: '',
    lastCalibrationDate: '',
    isActive: true,
  });

  // Fetch tanks
  const { data: tanks, isLoading } = useQuery<Tank[]>({
    queryKey: ['tanks'],
    queryFn: async () => {
      const res = await fetch('/api/tanks');
      if (!res.ok) throw new Error('Failed to fetch tanks');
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
      const res = await fetch('/api/tanks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to create tank');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] });
      toast.success('Tank created successfully');
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to create tank', { description: error.message });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData> }) => {
      const res = await fetch(`/api/tanks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to update tank');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] });
      toast.success('Tank updated successfully');
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to update tank', { description: error.message });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tanks/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to delete tank');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] });
      toast.success('Tank deleted successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to delete tank', { description: error.message });
    },
  });

  // Import calibration mutation
  const importCalibrationMutation = useMutation({
    mutationFn: async ({ tankId, points }: { tankId: string; points: Array<{ dipCm: number; volumeLiters: number }> }) => {
      const res = await fetch(`/api/tanks/${tankId}/calibration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to import calibration');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tanks'] });
      toast.success('Calibration points imported successfully');
      handleCloseCalibrationDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to import calibration', { description: error.message });
    },
  });

  const handleOpenDialog = (tank?: Tank) => {
    if (tank) {
      setEditingTank(tank);
      setFormData({
        tankNumber: tank.tankNumber,
        fuelTypeId: tank.fuelType.id,
        capacityLiters: tank.capacityLiters,
        minimumThresholdLiters: tank.minimumThresholdLiters,
        installationDate: '',
        lastCalibrationDate: '',
        isActive: tank.isActive,
      });
    } else {
      setEditingTank(null);
      setFormData({
        tankNumber: '',
        fuelTypeId: '',
        capacityLiters: '',
        minimumThresholdLiters: '',
        installationDate: '',
        lastCalibrationDate: '',
        isActive: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingTank(null);
  };

  const handleOpenCalibrationDialog = (tankId: string) => {
    setSelectedTankForCalibration(tankId);
    setCalibrationData('');
    setIsCalibrationDialogOpen(true);
  };

  const handleCloseCalibrationDialog = () => {
    setIsCalibrationDialogOpen(false);
    setSelectedTankForCalibration(null);
    setCalibrationData('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTank) {
      updateMutation.mutate({ id: editingTank.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleImportCalibration = () => {
    try {
      // Parse CSV data (format: dipCm,volumeLiters)
      const lines = calibrationData.trim().split('\n');
      const points = lines
        .filter(line => line.trim())
        .map(line => {
          const [dipCm, volumeLiters] = line.split(',').map(v => parseFloat(v.trim()));
          if (isNaN(dipCm) || isNaN(volumeLiters)) {
            throw new Error('Invalid data format. Use: dipCm,volumeLiters');
          }
          return { dipCm, volumeLiters };
        });

      if (points.length < 2) {
        throw new Error('At least 2 calibration points required');
      }

      if (selectedTankForCalibration) {
        importCalibrationMutation.mutate({ tankId: selectedTankForCalibration, points });
      }
    } catch (error) {
      toast.error('Invalid calibration data', {
        description: error instanceof Error ? error.message : 'Check format',
      });
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this tank?')) {
      deleteMutation.mutate(id);
    }
  };

  const generateSampleCalibration = () => {
    const sample = Array.from({ length: 21 }, (_, i) => {
      const dipCm = i * 10;
      const volumeLiters = i * 500;
      return `${dipCm},${volumeLiters}`;
    }).join('\n');
    setCalibrationData(sample);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Storage Tanks</h1>
          <p className="text-muted-foreground">
            Manage underground storage tanks and calibration
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="mr-2 h-4 w-4" />
          Add Tank
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12">Loading...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tanks?.map((tank) => (
            <Card key={tank.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Container className="h-5 w-5 text-blue-600" />
                    <CardTitle>{tank.tankNumber}</CardTitle>
                  </div>
                  <Badge variant={tank.isActive ? 'default' : 'secondary'}>
                    {tank.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <CardDescription>{tank.fuelType.name} ({tank.fuelType.code})</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Capacity:</span>{' '}
                    <span className="font-medium">{formatLiters(parseFloat(tank.capacityLiters))}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Min Threshold:</span>{' '}
                    <span className="font-medium">{formatLiters(parseFloat(tank.minimumThresholdLiters))}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Calibration Points:</span>{' '}
                    <span className="font-medium">{tank._count.calibrationPoints}</span>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => handleOpenDialog(tank)}>
                      <Edit className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleOpenCalibrationDialog(tank.id)}>
                      <Upload className="mr-1 h-3 w-3" />
                      Calibration
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(tank.id)}>
                      <Trash2 className="mr-1 h-3 w-3" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTank ? 'Edit Tank' : 'Add Tank'}</DialogTitle>
            <DialogDescription>
              {editingTank ? 'Update tank details' : 'Create a new storage tank'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="tankNumber">Tank Number</Label>
                <Input
                  id="tankNumber"
                  placeholder="e.g., T-001"
                  value={formData.tankNumber}
                  onChange={(e) => setFormData({ ...formData, tankNumber: e.target.value })}
                  required
                />
              </div>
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
                <Label htmlFor="capacityLiters">Capacity (Liters)</Label>
                <Input
                  id="capacityLiters"
                  type="number"
                  step="0.001"
                  placeholder="e.g., 10000"
                  value={formData.capacityLiters}
                  onChange={(e) => setFormData({ ...formData, capacityLiters: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minimumThresholdLiters">Minimum Threshold (Liters)</Label>
                <Input
                  id="minimumThresholdLiters"
                  type="number"
                  step="0.001"
                  placeholder="e.g., 1000"
                  value={formData.minimumThresholdLiters}
                  onChange={(e) => setFormData({ ...formData, minimumThresholdLiters: e.target.value })}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingTank ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Calibration Import Dialog */}
      <Dialog open={isCalibrationDialogOpen} onOpenChange={setIsCalibrationDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Calibration Points</DialogTitle>
            <DialogDescription>
              Import dip-to-volume calibration data (CSV format: dipCm,volumeLiters)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Calibration Data</Label>
                <Button type="button" variant="outline" size="sm" onClick={generateSampleCalibration}>
                  <Download className="mr-1 h-3 w-3" />
                  Load Sample
                </Button>
              </div>
              <Textarea
                placeholder="0,0&#10;10,500&#10;20,1000&#10;..."
                value={calibrationData}
                onChange={(e) => setCalibrationData(e.target.value)}
                rows={12}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Format: Each line should be dipCm,volumeLiters (e.g., 10,500)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCloseCalibrationDialog}>
              Cancel
            </Button>
            <Button onClick={handleImportCalibration} disabled={importCalibrationMutation.isPending}>
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
