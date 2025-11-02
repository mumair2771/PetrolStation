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
import { Plus, Gauge, Fuel } from 'lucide-react';
import { toast } from 'sonner';

type Pump = {
  id: string;
  pumpNumber: string;
  location?: string;
  isActive: boolean;
  nozzles: Nozzle[];
};

type Nozzle = {
  id: string;
  nozzleNumber: string;
  isActive: boolean;
  fuelType: {
    id: string;
    name: string;
    code: string;
  };
  tank: {
    id: string;
    tankNumber: string;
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

type FuelType = {
  id: string;
  name: string;
  code: string;
};

export default function PumpsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('pumps');
  const [isPumpDialogOpen, setIsPumpDialogOpen] = useState(false);
  const [isNozzleDialogOpen, setIsNozzleDialogOpen] = useState(false);
  const [pumpFormData, setPumpFormData] = useState({
    pumpNumber: '',
    location: '',
    isActive: true,
  });
  const [nozzleFormData, setNozzleFormData] = useState({
    pumpId: '',
    nozzleNumber: '',
    fuelTypeId: '',
    tankId: '',
    isActive: true,
  });

  // Fetch pumps
  const { data: pumps, isLoading: pumpsLoading } = useQuery<Pump[]>({
    queryKey: ['pumps'],
    queryFn: async () => {
      const res = await fetch('/api/pumps');
      if (!res.ok) throw new Error('Failed to fetch pumps');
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

  // Create pump mutation
  const createPumpMutation = useMutation({
    mutationFn: async (data: typeof pumpFormData) => {
      const res = await fetch('/api/pumps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to create pump');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pumps'] });
      toast.success('Pump created successfully');
      handleClosePumpDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to create pump', { description: error.message });
    },
  });

  // Create nozzle mutation
  const createNozzleMutation = useMutation({
    mutationFn: async (data: typeof nozzleFormData) => {
      const res = await fetch('/api/nozzles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error?.message || 'Failed to create nozzle');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nozzles'] });
      queryClient.invalidateQueries({ queryKey: ['pumps'] });
      toast.success('Nozzle created successfully');
      handleCloseNozzleDialog();
    },
    onError: (error: Error) => {
      toast.error('Failed to create nozzle', { description: error.message });
    },
  });

  const handleOpenPumpDialog = () => {
    setPumpFormData({
      pumpNumber: '',
      location: '',
      isActive: true,
    });
    setIsPumpDialogOpen(true);
  };

  const handleClosePumpDialog = () => {
    setIsPumpDialogOpen(false);
  };

  const handleOpenNozzleDialog = () => {
    setNozzleFormData({
      pumpId: '',
      nozzleNumber: '',
      fuelTypeId: '',
      tankId: '',
      isActive: true,
    });
    setIsNozzleDialogOpen(true);
  };

  const handleCloseNozzleDialog = () => {
    setIsNozzleDialogOpen(false);
  };

  const handleSubmitPump = (e: React.FormEvent) => {
    e.preventDefault();
    createPumpMutation.mutate(pumpFormData);
  };

  const handleSubmitNozzle = (e: React.FormEvent) => {
    e.preventDefault();
    createNozzleMutation.mutate(nozzleFormData);
  };

  // Filter tanks by selected fuel type
  const filteredTanks = tanks?.filter(
    (tank) => tank.fuelType.id === nozzleFormData.fuelTypeId
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pumps & Nozzles</h1>
          <p className="text-muted-foreground">
            Manage fuel dispensing equipment
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pumps">Pumps</TabsTrigger>
          <TabsTrigger value="nozzles">Nozzles</TabsTrigger>
        </TabsList>

        <TabsContent value="pumps" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={handleOpenPumpDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add Pump
            </Button>
          </div>

          {pumpsLoading ? (
            <div className="text-center py-12">Loading...</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pumps?.map((pump) => (
                <Card key={pump.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <Gauge className="h-5 w-5 text-blue-600" />
                        <CardTitle>{pump.pumpNumber}</CardTitle>
                      </div>
                      <Badge variant={pump.isActive ? 'default' : 'secondary'}>
                        {pump.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    {pump.location && <CardDescription>{pump.location}</CardDescription>}
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-sm">
                        <span className="text-muted-foreground">Nozzles:</span>{' '}
                        <span className="font-medium">{pump.nozzles.length}</span>
                      </div>
                      {pump.nozzles.length > 0 && (
                        <div className="space-y-1">
                          {pump.nozzles.map((nozzle) => (
                            <div key={nozzle.id} className="text-xs flex items-center gap-2">
                              <Fuel className="h-3 w-3" />
                              <span>{nozzle.nozzleNumber}</span>
                              <span className="text-muted-foreground">-</span>
                              <span>{nozzle.fuelType.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="nozzles" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={handleOpenNozzleDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add Nozzle
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {nozzles?.map((nozzle) => (
              <Card key={nozzle.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Fuel className="h-5 w-5 text-green-600" />
                      <CardTitle>{nozzle.nozzleNumber}</CardTitle>
                    </div>
                    <Badge variant={nozzle.isActive ? 'default' : 'secondary'}>
                      {nozzle.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <CardDescription>
                    {nozzle.fuelType.name} ({nozzle.fuelType.code})
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="text-muted-foreground">Tank:</span>{' '}
                      <span className="font-medium">{nozzle.tank.tankNumber}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Pump Dialog */}
      <Dialog open={isPumpDialogOpen} onOpenChange={setIsPumpDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Pump</DialogTitle>
            <DialogDescription>Create a new fuel pump</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitPump}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="pumpNumber">Pump Number</Label>
                <Input
                  id="pumpNumber"
                  placeholder="e.g., P-001"
                  value={pumpFormData.pumpNumber}
                  onChange={(e) => setPumpFormData({ ...pumpFormData, pumpNumber: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location (Optional)</Label>
                <Input
                  id="location"
                  placeholder="e.g., North Side"
                  value={pumpFormData.location}
                  onChange={(e) => setPumpFormData({ ...pumpFormData, location: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClosePumpDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={createPumpMutation.isPending}>
                Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Nozzle Dialog */}
      <Dialog open={isNozzleDialogOpen} onOpenChange={setIsNozzleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Nozzle</DialogTitle>
            <DialogDescription>Create a new fuel nozzle</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitNozzle}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nozzleNumber">Nozzle Number</Label>
                <Input
                  id="nozzleNumber"
                  placeholder="e.g., N-001"
                  value={nozzleFormData.nozzleNumber}
                  onChange={(e) => setNozzleFormData({ ...nozzleFormData, nozzleNumber: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pumpId">Pump</Label>
                <Select
                  value={nozzleFormData.pumpId}
                  onValueChange={(value) => setNozzleFormData({ ...nozzleFormData, pumpId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pump" />
                  </SelectTrigger>
                  <SelectContent>
                    {pumps?.map((pump) => (
                      <SelectItem key={pump.id} value={pump.id}>
                        {pump.pumpNumber} {pump.location && `(${pump.location})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="fuelTypeId">Fuel Type</Label>
                <Select
                  value={nozzleFormData.fuelTypeId}
                  onValueChange={(value) => setNozzleFormData({ ...nozzleFormData, fuelTypeId: value, tankId: '' })}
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
                <Label htmlFor="tankId">Tank</Label>
                <Select
                  value={nozzleFormData.tankId}
                  onValueChange={(value) => setNozzleFormData({ ...nozzleFormData, tankId: value })}
                  disabled={!nozzleFormData.fuelTypeId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={nozzleFormData.fuelTypeId ? "Select tank" : "Select fuel type first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredTanks?.map((tank) => (
                      <SelectItem key={tank.id} value={tank.id}>
                        {tank.tankNumber} ({tank.fuelType.name})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseNozzleDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={createNozzleMutation.isPending}>
                Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
