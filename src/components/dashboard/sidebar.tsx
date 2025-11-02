'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Fuel,
  Container,
  Gauge,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  FileText,
  Settings,
  Users,
  ClipboardList,
  Calendar,
  AlertCircle,
  Activity,
  ScrollText,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Nozzle Status', href: '/dashboard/nozzle-status', icon: Activity },
  { name: 'Nozzle Logs', href: '/dashboard/nozzle-logs', icon: ScrollText },
  { name: 'Fuel Types', href: '/dashboard/fuel-types', icon: Fuel },
  { name: 'Tanks', href: '/dashboard/tanks', icon: Container },
  { name: 'Pumps & Nozzles', href: '/dashboard/pumps', icon: Gauge },
  { name: 'Fuel Prices', href: '/dashboard/prices', icon: DollarSign },
  { name: 'Purchases', href: '/dashboard/purchases', icon: ShoppingCart },
  { name: 'Sales', href: '/dashboard/sales', icon: TrendingUp },
  { name: 'Shifts', href: '/dashboard/shifts', icon: Calendar },
  { name: 'Dip Readings', href: '/dashboard/dip-readings', icon: ClipboardList },
  { name: 'Expenses', href: '/dashboard/expenses', icon: FileText },
  { name: 'Compliance', href: '/dashboard/compliance', icon: AlertCircle },
  { name: 'Reports', href: '/dashboard/reports', icon: FileText },
  { name: 'Users', href: '/dashboard/users', icon: Users },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-white">
      <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
        <Fuel className="h-8 w-8 text-blue-400" />
        <div>
          <h1 className="text-lg font-bold">Petrol Station</h1>
          <p className="text-xs text-slate-400">Management System</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4" suppressHydrationWarning>
        {navigation.map((item) => {
          // Exact match for dashboard, prefix match for others
          const isActive = item.href === '/dashboard' 
            ? pathname === '/dashboard'
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              )}
              suppressHydrationWarning
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
