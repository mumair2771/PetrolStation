import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, FileText, AlertCircle } from 'lucide-react';

export default function CompliancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compliance</h1>
        <p className="text-muted-foreground">
          Track licenses, calibrations, and regulatory requirements
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <CardTitle>Licenses</CardTitle>
              </div>
              <Button size="sm" disabled>
                <Plus className="mr-2 h-4 w-4" />
                Add
              </Button>
            </div>
            <CardDescription>Station licenses and permits</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground text-center py-8">
              No licenses recorded yet
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                <CardTitle>Pump Calibrations</CardTitle>
              </div>
              <Button size="sm" disabled>
                <Plus className="mr-2 h-4 w-4" />
                Add
              </Button>
            </div>
            <CardDescription>Calibration certificates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground text-center py-8">
              No calibration records yet
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compliance Features (Coming Soon)</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• License expiry tracking and alerts</li>
            <li>• Calibration due date reminders (30-day advance)</li>
            <li>• Document upload and storage</li>
            <li>• Renewal workflow</li>
            <li>• Compliance dashboard</li>
            <li>• Regulatory reporting</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
