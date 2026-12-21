import {
  LayoutDashboard,
  FileText,
  Receipt,
  Search,
  Settings,
  BriefcaseBusiness,
} from 'lucide-react';
import type { DashboardNavTab } from './DashboardLayout';
export interface NavItem {
  tab: DashboardNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}
export const NAV_ITEMS: NavItem[] = [
  { tab: 'overview',  label: 'Dashboard Overview',   icon: LayoutDashboard },
  { tab: 'invoices',  label: 'Invoices',              icon: FileText        },
  { tab: 'taxes',     label: 'Taxes & VAT',           icon: Receipt         },
  { tab: 'search',    label: 'Content-Based Search',  icon: Search          },
  { tab: 'use-cases', label: 'Use Cases',             icon: BriefcaseBusiness },
  { tab: 'settings',  label: 'Settings',              icon: Settings        },
];
