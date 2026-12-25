import {
  LayoutDashboard,
  FileText,
  Receipt,
  Search,
  Settings,
  ClipboardCheck,
  TriangleAlert,
  Building2,
  BarChart3,
  FilePieChart,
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
  { tab: 'review',    label: 'Invoice Review',        icon: ClipboardCheck  },
  { tab: 'anomalies', label: 'Anomalies',             icon: TriangleAlert   },
  { tab: 'vendors',   label: 'Vendors',               icon: Building2       },
  { tab: 'taxes',     label: 'Taxes & VAT',           icon: Receipt         },
  { tab: 'analytics', label: 'Analytics',             icon: BarChart3       },
  { tab: 'search',    label: 'Content-Based Search',  icon: Search          },
  { tab: 'reports',   label: 'Reports',               icon: FilePieChart    },
  { tab: 'settings',  label: 'Settings',              icon: Settings        },
];
