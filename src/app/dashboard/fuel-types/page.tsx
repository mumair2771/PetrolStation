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
import { Plus, Edit, Trash2, Fuel } from 'lucide-react';
import { toast } from 'sonner';

type FuelType = {
  id: string;
  name: string;
  code: string;
  unit: 'LITER' | 'KG';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export default function FuelTypesPage() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingFuelType, setEditingFuelType] = useState<FuelType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    unit: 'LITER' as 'LITER' | 'KG',
    isActive: true,
  });

  // Fetch fuel types
  const { data: fuelTypes, isLoading } = useQuery<FuelType[]>({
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
      const res = await fetch('/api/fuel-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to create fuel type');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-types'] });
      toast.success('Fuel type created successfully');
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to create fuel type', {
        description: error.message,
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData> }) => {
      const res = await fetch(`/api/fuel-types/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to update fuel type');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-types'] });
      toast.success('Fuel type updated successfully');
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to update fuel type', {
        description: error.message,
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/fuel-types/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to delete fuel type');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-types'] });
      toast.success('Fuel type deleted successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to delete fuel type', {
        description: error.message,
      });
    },
  });

  const handleOpenDialog = (fuelType?: FuelType) => {
    if (fuelType) {
      setEditingFuelType(fuelType);
      setFormData({
        name: fuelType.name,
        code: fuelType.code,
        unit: fuelType.unit,
        isActive: fuelType.isActive,
      });
    } else {
      setEditingFuelType(null);
      setFormData({
        name: '',
        code: '',
        unit: 'LITER',
        isActive: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingFuelType(null);
    setFormData({
      name: '',
      code: '',
      unit: 'LITER',
      isActive: true,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingFuelType) {
      updateMutation.mutate({ id: editingFuelType.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this fuel type?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fuel Types</h1>
          <p className="text-muted-foreground">
            Manage fuel types available at your station
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="mr-2 h-4 w-4" />
          Add Fuel Type
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12">Loading...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {fuelTypes?.map((fuelType) => (
            <Card key={fuelType.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Fuel className="h-5 w-5 text-blue-600" />
                    <CardTitle>{fuelType.name}</CardTitle>
                  </div>
                  <Badge variant={fuelType.isActive ? 'default' : 'secondary'}>
                    {fuelType.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <CardDescription>Code: {fuelType.code}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Unit:</span>{' '}
                    <span className="font-medium">{fuelType.unit}</span>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDialog(fuelType)}
                    >
                      <Edit className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(fuelType.id)}
                    >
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingFuelType ? 'Edit Fuel Type' : 'Add Fuel Type'}
            </DialogTitle>
            <DialogDescription>
              {editingFuelType
                ? 'Update the fuel type details'
                : 'Create a new fuel type for your station'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Petrol"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input
                  id="code"
                  placeholder="e.g., PTL"
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({ ...formData, code: e.target.value.toUpperCase() })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(value: 'LITER' | 'KG') =>
                    setFormData({ ...formData, unit: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LITER">Liter</SelectItem>
                    <SelectItem value="KG">Kilogram</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingFuelType ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
