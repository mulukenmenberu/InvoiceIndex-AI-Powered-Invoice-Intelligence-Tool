import React, { useEffect, useState } from 'react';
import { 
  UploadCloud, 
  ArrowLeft, 
  Bell, 
  ExternalLink,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { OverviewView } from './OverviewView';
import { InvoiceListView } from '../invoices/InvoiceListView';
import { TaxesView } from '../taxes/TaxesView';
import { SearchConsoleView } from '../search/SearchConsoleView';
import { SettingsView } from './SettingsView';
import { UseCasesView } from './UseCasesView';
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

export type DashboardNavTab = 'overview' | 'invoices' | 'taxes' | 'search' | 'use-cases' | 'settings';

const tabFromPath = (pathname: string): DashboardNavTab => {
  if (pathname.endsWith('/invoices')) return 'invoices';
  if (pathname.endsWith('/taxes')) return 'taxes';
  if (pathname.endsWith('/search')) return 'search';
  if (pathname.endsWith('/use-cases')) return 'use-cases';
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
  const demoName = sessionStorage.getItem('invoiceindex_demo_name') || 'Demo User';
  const demoCompany = sessionStorage.getItem('invoiceindex_demo_company') || 'Personal Workspace';
  const demoInitial = demoName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-900 font-sans">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col justify-between p-5 shrink-0">
        <div>
          {/* Brand & Back Button */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <InvoiceIndexLogo className="w-8 h-8" />
              <div>
                <BrandText size="small" />
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] text-slate-400 font-medium">AI Intelligence Console</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#155EEF] border border-[#D6E4FF]">β</span>
                </div>
              </div>
            </div>
            <button
              onClick={onBackToLanding}
              title="Return to Landing Page"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Action: Upload Invoice */}
          <button
            onClick={() => setIsUploadOpen(true)}
            className="w-full mb-6 py-2.5 px-4 rounded-xl bg-[#155EEF] text-white text-xs font-bold shadow-md shadow-[#155EEF]/20 hover:shadow-[#155EEF]/30 hover:brightness-105 transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Invoice</span>
          </button>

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
                  <Icon className="w-4 h-4 text-[#155EEF]" />
                  <span>{label}</span>
                </a>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="p-3 bg-[#EFF6FF]/60 rounded-xl border border-[#D6E4FF]/50 space-y-2">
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
          </div>

          <button
            onClick={onBackToLanding}
            className="w-full flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#155EEF] transition-colors"
          >
            <span>Back to Landing Page</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-extrabold text-slate-900 capitalize">
              {activeTab === 'overview' ? 'Overview' : activeTab === 'invoices' ? 'Invoice Management' : activeTab === 'taxes' ? 'Taxes & VAT' : activeTab === 'search' ? 'Content Search' : activeTab === 'use-cases' ? 'Use Cases' : 'Workspace Settings'}
            </h1>
            <span className="text-[10px] bg-[#EFF6FF] text-[#155EEF] border border-[#D6E4FF] px-2 py-0.5 rounded-full font-bold">
              Beta
            </span>
          </div>

          <div className="flex items-center gap-3">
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
          {activeTab === 'use-cases' && <UseCasesView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Upload Modal */}
      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </div>
  );
};
