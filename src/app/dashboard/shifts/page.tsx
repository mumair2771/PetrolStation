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
import { Textarea } from '@/components/ui/textarea';
import { Plus, Calendar, Clock, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { formatPKR } from '@/lib/utils';
import { format } from 'date-fns';

type Shift = {
  id: string;
  shiftDate: string;
  shiftType: 'MORNING' | 'EVENING' | 'NIGHT';
  startTime: string;
  endTime?: string;
  openingCash: string;
  closingCash?: string;
  expectedCash?: string;
  cashVariance?: string;
  status: 'OPEN' | 'CLOSED';
  notes?: string;
  operatorId: string;
};

type User = {
  id: string;
  fullName: string;
  email: string;
};

export default function ShiftsPage() {
  const queryClient = useQueryClient();
  const [isOpenDialogOpen, setIsOpenDialogOpen] = useState(false);
  const [isCloseDialogOpen, setIsCloseDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [openFormData, setOpenFormData] = useState({
    shiftDate: new Date().toISOString().split('T')[0],
    shiftType: 'MORNING' as 'MORNING' | 'EVENING' | 'NIGHT',
    operatorId: '',
    supervisorId: '',
    openingCash: '',
    notes: '',
  });
  const [closeFormData, setCloseFormData] = useState({
    closingCash: '',
    notes: '',
  });

  // Fetch shifts
  const { data: shifts, isLoading } = useQuery<Shift[]>({
    queryKey: ['shifts'],
    queryFn: async () => {
      const res = await fetch('/api/shifts');
      if (!res.ok) throw new Error('Failed to fetch shifts');
      const data = await res.json();
      return data.data;
    },
  });

  // Fetch users (operators)
  const { data: users } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      return data.data;
    },
  });

  // Open shift mutation
  const openShiftMutation = useMutation({
    mutationFn: async (data: typeof openFormData) => {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch('/api/shifts/open', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to open shift' } }));
        throw new Error(error.error?.message || 'Failed to open shift');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Shift opened successfully');
      setIsOpenDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error('Failed to open shift', { description: error.message });
    },
  });

  // Close shift mutation
  const closeShiftMutation = useMutation({
    mutationFn: async ({ shiftId, data }: { shiftId: string; data: typeof closeFormData }) => {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch(`/api/shifts/${shiftId}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: { message: 'Failed to close shift' } }));
        throw new Error(error.error?.message || 'Failed to close shift');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Shift closed successfully');
      setIsCloseDialogOpen(false);
      setSelectedShift(null);
    },
    onError: (error: Error) => {
      toast.error('Failed to close shift', { description: error.message });
    },
  });

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    openShiftMutation.mutate(openFormData);
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedShift) {
      closeShiftMutation.mutate({ shiftId: selectedShift.id, data: closeFormData });
    }
  };

  const openShifts = shifts?.filter(s => s.status === 'OPEN') || [];
  const closedShifts = shifts?.filter(s => s.status === 'CLOSED') || [];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Shifts</h1>
          <p className="text-muted-foreground">
            Manage operator shifts and cash reconciliation
          </p>
        </div>
        <Button onClick={() => setIsOpenDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Open Shift
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Shifts</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openShifts.length}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Shifts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shifts?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total shifts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cash Variance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPKR(closedShifts.reduce((sum, s) => sum + Number(s.cashVariance || 0), 0))}
            </div>
            <p className="text-xs text-muted-foreground">Total variance</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Closed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{closedShifts.length}</div>
            <p className="text-xs text-muted-foreground">Completed shifts</p>
          </CardContent>
        </Card>
      </div>

      {/* Open Shifts */}
      {openShifts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Open Shifts</CardTitle>
            <CardDescription>Currently active shifts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {openShifts.map((shift) => (
                <div key={shift.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-medium">{shift.shiftType} Shift</p>
                    <p className="text-sm text-muted-foreground">
                      Started: {format(new Date(shift.startTime), 'PPp')}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Opening Cash: {formatPKR(Number(shift.openingCash))}
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      setSelectedShift(shift);
                      setCloseFormData({ closingCash: '', notes: '' });
                      setIsCloseDialogOpen(true);
                    }}
                  >
                    Close Shift
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Closed Shifts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Shifts</CardTitle>
          <CardDescription>Shift history</CardDescription>
        </CardHeader>
        <CardContent>
          {closedShifts.length > 0 ? (
            <div className="space-y-3">
              {closedShifts.slice(0, 10).map((shift) => (
                <div key={shift.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{shift.shiftType} Shift</p>
                      <Badge variant="secondary">Closed</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(shift.shiftDate), 'PPP')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">
                      Opening: {formatPKR(Number(shift.openingCash))}
                    </p>
                    <p className="text-sm">
                      Closing: {formatPKR(Number(shift.closingCash || 0))}
                    </p>
                    <p className={`text-sm font-medium ${Number(shift.cashVariance) !== 0 ? 'text-red-600' : 'text-green-600'}`}>
                      Variance: {formatPKR(Number(shift.cashVariance || 0))}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-8">
              No shifts recorded yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Open Shift Dialog */}
      <Dialog open={isOpenDialogOpen} onOpenChange={setIsOpenDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open Shift</DialogTitle>
            <DialogDescription>Start a new operator shift</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleOpenShift}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="shiftDate">Shift Date</Label>
                <Input
                  id="shiftDate"
                  type="date"
                  value={openFormData.shiftDate}
                  onChange={(e) => setOpenFormData({ ...openFormData, shiftDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shiftType">Shift Type</Label>
                <Select
                  value={openFormData.shiftType}
                  onValueChange={(value: 'MORNING' | 'EVENING' | 'NIGHT') =>
                    setOpenFormData({ ...openFormData, shiftType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MORNING">Morning</SelectItem>
                    <SelectItem value="EVENING">Evening</SelectItem>
                    <SelectItem value="NIGHT">Night</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="operatorId">Operator</Label>
                <Select
                  value={openFormData.operatorId}
                  onValueChange={(value) => setOpenFormData({ ...openFormData, operatorId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select operator" />
                  </SelectTrigger>
                  <SelectContent>
                    {users?.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="openingCash">Opening Cash (PKR)</Label>
                <Input
                  id="openingCash"
                  type="number"
                  step="0.01"
                  placeholder="e.g., 5000"
                  value={openFormData.openingCash}
                  onChange={(e) => setOpenFormData({ ...openFormData, openingCash: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any notes..."
                  value={openFormData.notes}
                  onChange={(e) => setOpenFormData({ ...openFormData, notes: e.target.value })}
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpenDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={openShiftMutation.isPending}>
                {openShiftMutation.isPending ? 'Opening...' : 'Open Shift'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Close Shift Dialog */}
      <Dialog open={isCloseDialogOpen} onOpenChange={setIsCloseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close Shift</DialogTitle>
            <DialogDescription>Complete shift and reconcile cash</DialogDescription>
          </DialogHeader>
          {selectedShift && (
            <form onSubmit={handleCloseShift}>
              <div className="space-y-4 py-4">
                <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                  <p className="text-sm">
                    <span className="text-muted-foreground">Shift Type:</span>{' '}
                    <span className="font-medium">{selectedShift.shiftType}</span>
                  </p>
                  <p className="text-sm">
                    <span className="text-muted-foreground">Opening Cash:</span>{' '}
                    <span className="font-medium">{formatPKR(Number(selectedShift.openingCash))}</span>
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="closingCash">Closing Cash (PKR)</Label>
                  <Input
                    id="closingCash"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 15000"
                    value={closeFormData.closingCash}
                    onChange={(e) => setCloseFormData({ ...closeFormData, closingCash: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="closeNotes">Notes (Optional)</Label>
                  <Textarea
                    id="closeNotes"
                    placeholder="Any observations..."
                    value={closeFormData.notes}
                    onChange={(e) => setCloseFormData({ ...closeFormData, notes: e.target.value })}
                    rows={2}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCloseDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={closeShiftMutation.isPending}>
                  {closeShiftMutation.isPending ? 'Closing...' : 'Close Shift'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
