import React, { useState } from 'react';
import { 
  FileText, 
  Search, 
  UploadCloud, 
  Settings, 
  LayoutDashboard, 
  ArrowLeft, 
  Bell, 
  ExternalLink,
  LogOut,
  Receipt
} from 'lucide-react';
import { OverviewView } from './OverviewView';
import { InvoiceListView } from '../invoices/InvoiceListView';
import { TaxesView } from '../taxes/TaxesView';
import { SearchConsoleView } from '../search/SearchConsoleView';
import { SettingsView } from './SettingsView';
import { UploadModal } from '../invoices/UploadModal';
import { InvoiceIndexLogo } from '../../components/common/InvoiceIndexLogo';
import { api } from '../../services/api';

interface DashboardLayoutProps {
  onBackToLanding: () => void;
}

export type DashboardNavTab = 'overview' | 'invoices' | 'taxes' | 'search' | 'settings';

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ onBackToLanding }) => {
  const [activeTab, setActiveTab] = useState<DashboardNavTab>('overview');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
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
                <span className="font-extrabold text-sm text-slate-900 block leading-tight">InvoiceIndex</span>
                <span className="text-[10px] text-slate-400 font-medium">AI Intelligence Console</span>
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
            className="w-full mb-6 py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 text-white text-xs font-bold shadow-md shadow-brand-500/25 hover:shadow-brand-500/40 hover:brightness-105 transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Invoice</span>
          </button>

          {/* Navigation Links */}
          <nav className="space-y-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                activeTab === 'overview'
                  ? 'bg-brand-50 text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-brand-600" />
              <span>Dashboard Overview</span>
            </button>

            <button
              onClick={() => setActiveTab('invoices')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                activeTab === 'invoices'
                  ? 'bg-brand-50 text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4 text-brand-600" />
              <span>Invoices</span>
            </button>

            <button
              onClick={() => setActiveTab('taxes')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                activeTab === 'taxes'
                  ? 'bg-brand-50 text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Receipt className="w-4 h-4 text-brand-600" />
              <span>Taxes &amp; VAT</span>
            </button>
            <button
              onClick={() => setActiveTab('search')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                activeTab === 'search'
                  ? 'bg-brand-50 text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Search className="w-4 h-4 text-brand-600" />
              <span>Content-Based Search</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                activeTab === 'settings'
                  ? 'bg-brand-50 text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Settings className="w-4 h-4 text-brand-600" />
              <span>Settings</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="p-3 bg-brand-50/60 rounded-xl border border-brand-200/50">
            <div className="flex items-center justify-between text-[11px] font-bold text-brand-900">
              <span>AWS Workspace</span>
              <span className="text-emerald-700">Connected</span>
            </div>
          </div>

          <button
            onClick={onBackToLanding}
            className="w-full flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-brand-600 transition-colors"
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
              {activeTab === 'overview' ? 'Overview' : activeTab === 'invoices' ? 'Invoice Management' : activeTab === 'taxes' ? 'Taxes & VAT' : activeTab === 'search' ? 'Content Search' : 'Workspace Settings'}
            </h1>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
              Live Demo
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors" aria-label="Notifications">
              <Bell className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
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
              onNavigateInvoices={() => setActiveTab('invoices')}
              onNavigateSearch={() => setActiveTab('search')}
              onOpenUpload={() => setIsUploadOpen(true)}
            />
          )}
          {activeTab === 'invoices' && (
            <InvoiceListView onOpenUpload={() => setIsUploadOpen(true)} />
          )}
          {activeTab === 'taxes' && <TaxesView />}
          {activeTab === 'search' && <SearchConsoleView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Upload Modal */}
      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </div>
  );
};
