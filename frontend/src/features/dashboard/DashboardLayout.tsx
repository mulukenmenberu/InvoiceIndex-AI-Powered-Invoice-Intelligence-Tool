import React, { useEffect, useState } from 'react';
import { 
  Bell, 
  ExternalLink,
  LogOut,
  Menu,
  ChevronLeft,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
} from 'lucide-react';
import { OverviewView } from './OverviewView';
import { InvoiceListView } from '../invoices/InvoiceListView';
import { TaxesView } from '../taxes/TaxesView';
import { SearchConsoleView } from '../search/SearchConsoleView';
import { SettingsView } from './SettingsView';
import { InvoiceReviewView } from './InvoiceReviewView';
import { AnomaliesView } from './AnomaliesView';
import { VendorsView } from './VendorsView';
import { AnalyticsView } from './AnalyticsView';
import { ReportsView } from './ReportsView';
import { UploadModal } from '../invoices/UploadModal';
import { InvoiceIndexLogo } from '../../components/common/InvoiceIndexLogo';
import { BrandText } from '../../components/common/BrandText';
import { api, UploadQuota } from '../../services/api';
import { uploadQueue, UploadNotification } from '../../services/uploadQueue';
import { NAV_ITEMS } from './navItems';

interface DashboardLayoutProps {
  onBackToLanding: () => void;
  onNavigateTab: (tab: DashboardNavTab) => void;
}

export type DashboardNavTab = 'overview' | 'invoices' | 'review' | 'anomalies' | 'vendors' | 'taxes' | 'analytics' | 'search' | 'reports' | 'settings';

const tabFromPath = (pathname: string): DashboardNavTab => {
  if (pathname.endsWith('/invoices')) return 'invoices';
  if (pathname.endsWith('/taxes')) return 'taxes';
  if (pathname.endsWith('/search')) return 'search';
  if (pathname.endsWith('/review')) return 'review';
  if (pathname.endsWith('/anomalies')) return 'anomalies';
  if (pathname.endsWith('/vendors')) return 'vendors';
  if (pathname.endsWith('/analytics')) return 'analytics';
  if (pathname.endsWith('/reports')) return 'reports';
  if (pathname.endsWith('/settings')) return 'settings';
  return 'overview';
};

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ onBackToLanding, onNavigateTab }) => {
  const [activeTab, setActiveTab] = useState<DashboardNavTab>(() => tabFromPath(window.location.pathname));

  useEffect(() => {
    const syncTab = () => setActiveTab(tabFromPath(window.location.pathname));
    window.addEventListener('popstate', syncTab);
    syncTab();
    return () => window.removeEventListener('popstate', syncTab);
  }, []);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadQuota, setUploadQuota] = useState<UploadQuota | null>(null);
  const [notifications, setNotifications] = useState<UploadNotification[]>([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('invoiceindex_sidebar_collapsed') === 'true');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalInvoices, setGlobalInvoices] = useState<any[]>([]);

  useEffect(() => {
    uploadQueue.initialize();
    const unsubscribe = uploadQueue.subscribe((state) => {
      setNotifications(state.notifications);
    });
    return unsubscribe;
  }, []);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  useEffect(() => {
    api.getUploadQuota().then(setUploadQuota).catch(() => setUploadQuota(null));
  }, [isUploadOpen, activeTab]);

  useEffect(() => {
    const normalized = globalQuery.trim();
    if (normalized.length < 2) {
      setGlobalInvoices([]);
      setGlobalLoading(false);
      return;
    }

    let active = true;
    setGlobalLoading(true);
    const timer = window.setTimeout(() => {
      api.listInvoices(normalized).then((response) => {
        if (active) setGlobalInvoices(response.items.slice(0, 5));
      }).catch(() => {
        if (active) setGlobalInvoices([]);
      }).finally(() => {
        if (active) setGlobalLoading(false);
      });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [globalQuery]);
  const demoName = sessionStorage.getItem('invoiceindex_demo_name') || 'Demo User';
  const demoCompany = sessionStorage.getItem('invoiceindex_demo_company') || 'Personal Workspace';
  const demoInitial = demoName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="h-screen bg-slate-50 flex flex-col md:flex-row text-slate-900 font-sans overflow-hidden">
      
      {/* Sidebar */}
      <aside className={`hidden md:flex ${sidebarCollapsed ? 'md:w-20' : 'md:w-64'} bg-white border-r border-slate-200 flex-col justify-between p-5 shrink-0 transition-[width] duration-300 sticky top-0 h-screen overflow-y-auto`}>

        <div>
          {/* Brand and Sidebar Control */}
          <div className={`${sidebarCollapsed ? 'flex flex-col items-center' : 'grid grid-cols-[1fr_auto]'} mb-6 pb-4 border-b border-slate-100`}>
            <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
              <InvoiceIndexLogo className="w-8 h-8 shrink-0" />
              {!sidebarCollapsed && <BrandText size="small" />}
            </div>
            <button
              onClick={() => setSidebarCollapsed((collapsed) => {
                const next = !collapsed;
                localStorage.setItem('invoiceindex_sidebar_collapsed', String(next));
                return next;
              })}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-400 shadow-sm hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            >
              <ChevronLeft className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
            </button>
            {!sidebarCollapsed && (
              <div className="col-span-2 flex items-center gap-1.5 mt-2 pl-[40px]">
                <span className="text-[10px] text-slate-400 font-medium">AI Intelligence Console</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#155EEF] border border-[#D6E4FF]"></span>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 text-xs font-semibold">
            {NAV_ITEMS.map(({ tab, label, icon: Icon }) => {
              const href = tab === 'overview' ? '/dashboard' : `/dashboard/${tab}`;
              return (
                <a
                  key={tab}
                  href={href}
                  onClick={(event) => {
                    event.preventDefault();
                    setActiveTab(tab);
                    onNavigateTab(tab);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                    activeTab === tab
                      ? 'bg-[#EFF6FF] text-[#1D4ED8] shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#155EEF] shrink-0" />
                  {!sidebarCollapsed && <span>{label}</span>}
                </a>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          {!sidebarCollapsed && <div className="p-3 bg-[#EFF6FF]/60 rounded-xl border border-[#D6E4FF]/50 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#080F24]">
              <span>AWS Workspace</span>
              <span className="text-emerald-700">Connected</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span>Daily uploads</span>
              <span className="font-extrabold text-[#155EEF]">{uploadQuota ? `${uploadQuota.used} of ${uploadQuota.limit} used` : '— of 3 used'}</span>
            </div>
            {uploadQuota && (
              <div className="h-1.5 rounded-full bg-white border border-[#D6E4FF] overflow-hidden">
                <div className="h-full rounded-full bg-[#155EEF] transition-all duration-500" style={{ width: `${Math.min((uploadQuota.used / uploadQuota.limit) * 100, 100)}%` }} />
              </div>
            )}
          </div>}

          <button
            onClick={onBackToLanding}
            className="w-full flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#155EEF] transition-colors"
          >
            {!sidebarCollapsed && <span>Back to Landing Page</span>}
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileDrawerOpen && (
        <>
          <button className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm md:hidden" onClick={() => setMobileDrawerOpen(false)} aria-label="Close navigation" />
          <aside className="fixed inset-y-0 left-0 z-50 w-[280px] bg-white border-r border-slate-200 p-5 shadow-2xl md:hidden animate-in slide-in-from-left-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5"><InvoiceIndexLogo className="w-8 h-8" /><BrandText size="small" /></div>
              <button onClick={() => setMobileDrawerOpen(false)} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close navigation"><X className="w-4 h-4" /></button>
            </div>
            <nav className="mt-5 space-y-1 text-xs font-semibold">
              {NAV_ITEMS.map(({ tab, label, icon: Icon }) => (
                <button key={tab} onClick={() => { setActiveTab(tab); onNavigateTab(tab); setMobileDrawerOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl ${activeTab === tab ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-slate-600 hover:bg-slate-50'}`}>
                  <Icon className="w-4 h-4 text-[#155EEF]" /><span>{label}</span>
                </button>
              ))}
            </nav>
          </aside>
        </>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pb-16 md:pb-0 h-screen">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileDrawerOpen(true)} className="md:hidden p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Open navigation"><Menu className="w-5 h-5" /></button>
            <h1 className="text-base font-extrabold text-slate-900 capitalize">
              {activeTab === 'overview' ? 'Overview' : activeTab === 'invoices' ? 'Invoice Management' : activeTab === 'review' ? 'Invoice Review' : activeTab === 'anomalies' ? 'Anomalies' : activeTab === 'vendors' ? 'Vendors' : activeTab === 'taxes' ? 'Taxes & VAT' : activeTab === 'analytics' ? 'Analytics' : activeTab === 'search' ? 'Content Search' : activeTab === 'reports' ? 'Reports' : 'Workspace Settings'}
            </h1>
            <span className="text-[10px] bg-[#EFF6FF] text-[#155EEF] border border-[#D6E4FF] px-2 py-0.5 rounded-full font-bold">
              Beta
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              {globalLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-[#155EEF]" />}
              <input
                value={globalQuery}
                onChange={(event) => {
                  setGlobalQuery(event.target.value);
                  setGlobalSearchOpen(true);
                }}
                onFocus={() => setGlobalSearchOpen(true)}
                onBlur={() => window.setTimeout(() => setGlobalSearchOpen(false), 150)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setGlobalSearchOpen(false);
                  if (event.key === 'Enter' && globalQuery.trim()) {
                    setGlobalSearchOpen(false);
                    onNavigateTab('search');
                  }
                }}
                placeholder="Search pages or invoices..."
                className="w-64 lg:w-80 pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#2563EB] focus:bg-white"
              />
              {globalSearchOpen && globalQuery.trim().length >= 2 && (
                <div className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pages and menu items</p>
                  </div>
                  {NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(globalQuery.toLowerCase().trim())).map((item) => (
                    <button
                      key={item.tab}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setGlobalQuery('');
                        setGlobalSearchOpen(false);
                        setActiveTab(item.tab);
                        onNavigateTab(item.tab);
                      }}
                      className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left text-xs text-slate-700 hover:bg-[#EFF6FF]"
                    >
                      <item.icon className="w-4 h-4 text-[#155EEF]" />
                      <span className="font-semibold">{item.label}</span>
                    </button>
                  ))}
                  {globalInvoices.length > 0 && (
                    <>
                      <div className="px-3 py-2 border-y border-slate-100"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Invoices</p></div>
                      {globalInvoices.map((invoice) => (
                        <button
                          key={invoice.invoice_id}
                          onClick={() => {
                            setGlobalQuery('');
                            setGlobalSearchOpen(false);
                            setActiveTab('search');
                            onNavigateTab('search');
                            window.history.replaceState({}, '', `/dashboard/search?search=${encodeURIComponent(globalQuery.trim())}`);
                          }}
                          className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50"
                        >
                          <div className="min-w-0"><p className="text-xs font-bold text-slate-800 truncate">{invoice.vendor_name}</p><p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">{invoice.invoice_number}</p></div>
                          <p className="text-xs font-extrabold text-slate-900 shrink-0">{invoice.currency} {invoice.total_amount.toFixed(2)}</p>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setNotificationOpen((open) => !open);
                  uploadQueue.markNotificationsRead();
                }}
                className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 min-w-4 h-4 px-1 rounded-full bg-[#155EEF] text-white text-[9px] font-bold flex items-center justify-center border-2 border-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">Notifications</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Upload and processing updates</p>
                    </div>
                    {notifications.length > 0 && (
                      <button onClick={() => uploadQueue.clearNotifications()} className="text-[10px] font-bold text-slate-400 hover:text-rose-600">Clear</button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <Bell className="w-5 h-5 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs text-slate-400">No notifications yet</p>
                      </div>
                    ) : notifications.map((notification) => (
                      <div key={notification.id} className="px-4 py-3 border-b border-slate-50 last:border-b-0 flex items-start gap-2.5">
                        <div className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${notification.kind === 'success' ? 'bg-emerald-50 text-emerald-600' : notification.kind === 'error' ? 'bg-rose-50 text-rose-600' : 'bg-[#EFF6FF] text-[#155EEF]'}`}>
                          {notification.kind === 'success' ? <CheckCircle2 className="w-4 h-4" /> : notification.kind === 'error' ? <AlertCircle className="w-4 h-4" /> : <Loader2 className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">{notification.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{notification.message}</p>
                          <p className="text-[9px] text-slate-400 mt-1">{new Date(notification.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center font-bold text-xs">
                {demoInitial}
              </div>
              <div className="hidden sm:block text-left text-xs">
                <span className="font-bold text-slate-800 block leading-tight">{demoName}</span>
                <span className="text-[10px] text-slate-400">{demoCompany}</span>
              </div>
            </div>
            <button
              onClick={() => { api.logout(); window.location.assign('/login'); }}
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* View Routing */}
        <main className="p-6 flex-1">
          {activeTab === 'overview' && (
            <OverviewView 
              onNavigateInvoices={() => {
                setActiveTab('invoices');
                onNavigateTab('invoices');
              }}
              onNavigateSearch={() => {
                setActiveTab('search');
                onNavigateTab('search');
              }}
              onOpenUpload={() => setIsUploadOpen(true)}
            />
          )}
          {activeTab === 'invoices' && (
            <InvoiceListView onOpenUpload={() => setIsUploadOpen(true)} />
          )}
          {activeTab === 'taxes' && <TaxesView />}
          {activeTab === 'search' && <SearchConsoleView />}
          {activeTab === 'review' && <InvoiceReviewView />}
          {activeTab === 'anomalies' && <AnomaliesView />}
          {activeTab === 'vendors' && <VendorsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Upload Modal */}
      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around">
        {[
          NAV_ITEMS[0],
          NAV_ITEMS[1],
          NAV_ITEMS[2],
          NAV_ITEMS[7],
          NAV_ITEMS[8],
        ].map(({ tab, icon: Icon }) => (
          <button key={tab} onClick={() => { setActiveTab(tab); onNavigateTab(tab); }} className={`min-w-[58px] flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl ${activeTab === tab ? 'text-[#155EEF] bg-[#EFF6FF]' : 'text-slate-500'}`}>
            <Icon className="w-4 h-4" /><span className="text-[9px] font-bold truncate max-w-[68px]">{tab === 'search' ? 'Search' : tab === 'reports' ? 'Reports' : tab === 'review' ? 'Review' : tab === 'invoices' ? 'Invoices' : 'Overview'}</span>
          </button>
        ))}
      </nav>

      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </div>
  );
};
