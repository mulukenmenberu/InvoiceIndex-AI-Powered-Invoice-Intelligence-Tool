import React from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { InvoiceIndexLogo } from '../common/InvoiceIndexLogo';
import { BrandText } from '../common/BrandText';

const GithubIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
    />
  </svg>
);

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200/80 pt-16 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-slate-100">
          
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <InvoiceIndexLogo className="w-8 h-8" />
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                <BrandText size="medium" />
              </span>
            </div>
            
            <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
              AI-Powered Invoice Intelligence &amp; Content-Based Search Platform. 
              Extract structured line items, taxes, and vendor details with Amazon Bedrock.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span className="text-[11px] font-medium text-slate-600">AWS Bedrock Models Active</span>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Product</h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><a href="#preview" className="hover:text-slate-900 transition-colors">Content Search Sandbox</a></li>
              <li><a href="#features" className="hover:text-slate-900 transition-colors">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-slate-900 transition-colors">How It Works</a></li>
              <li><a href="#pricing" className="hover:text-slate-900 transition-colors">Pricing &amp; Plans</a></li>
            </ul>
          </div>

          {/* Developers & Open Source */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Resources</h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <a 
                  href="https://github.com/mulukenmenberu/InvoiceIndex-AI-Powered-Invoice-Intelligence-Tool" 
                  target="_blank" 
                  rel="noreferrer"
                  className="hover:text-slate-900 transition-colors flex items-center gap-1.5"
                >
                  <GithubIcon className="w-3.5 h-3.5 text-slate-700" />
                  <span>GitHub Repository</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/mulukenmenberu/InvoiceIndex-AI-Powered-Invoice-Intelligence-Tool/blob/main/docs/architecture/ARCHITECTURE.md"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-slate-900 transition-colors flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                  <span>Architecture Overview</span>
                </a>
              </li>
              <li>
                <a href="#demo" className="hover:text-slate-900 transition-colors flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                  <span>Security &amp; Compliance</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Community & Legal */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">License</h4>
            <p className="text-xs text-slate-500 leading-relaxed mb-3">
              Open-source software licensed under the Apache 2.0 License. Built for enterprise invoice clarity.
            </p>
            <span className="text-[10px] font-mono text-slate-400">v0.1.0-alpha</span>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} InvoiceIndex. All rights reserved.</p>
          <div className="flex items-center gap-1 text-slate-400">
            <span>Crafted for high-accuracy financial intelligence</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
