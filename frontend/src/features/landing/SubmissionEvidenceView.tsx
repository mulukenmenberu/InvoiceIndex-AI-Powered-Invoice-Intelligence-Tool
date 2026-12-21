import React from 'react';
import { CheckCircle2, Server, Code2, Film, ShieldCheck, ExternalLink, Coins, Cloud } from 'lucide-react';

export const SubmissionEvidenceView: React.FC = () => (
  <article className="max-w-5xl mx-auto space-y-6">
    <header className="rounded-3xl border border-white/90 bg-white/70 p-6 sm:p-8 shadow-[0_18px_50px_-24px_rgba(21,94,239,0.28)] backdrop-blur-xl">
      <div className="inline-flex items-center gap-2 rounded-full border border-[#D6E4FF] bg-[#EFF6FF] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#155EEF]">
        <ShieldCheck className="w-3.5 h-3.5" /> Hackathon evidence
      </div>
      <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#080F24]">InvoiceIndex Submission Evidence</h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#52617A]">A public verification summary for the InvoiceIndex AWS Amplify application, architecture, repository, and AWS Agent Toolkit use.</p>
    </header>

    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {[
        { icon: Cloud, title: 'AWS Amplify', text: 'Frontend hosting and infrastructure deployment' },
        { icon: Server, title: 'Serverless backend', text: 'API Gateway, Lambda, S3, DynamoDB, KMS, and Secrets Manager' },
        { icon: CheckCircle2, title: 'Live application', text: 'Public Amplify Hosting URL with SPA routing' },
      ].map((item) => {
        const Icon = item.icon;
        return <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><Icon className="w-5 h-5 text-[#155EEF] mb-3" /><h2 className="text-xs font-bold text-[#080F24]">{item.title}</h2><p className="mt-1 text-[11px] leading-relaxed text-slate-500">{item.text}</p></div>;
      })}
    </section>

    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
      <div>
        <h2 className="text-lg font-extrabold text-[#080F24]">Submission Links</h2>
        <p className="mt-1 text-sm text-[#52617A]">Repository and public evidence for judges and reviewers.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a href="https://github.com/mulukenmenberu/InvoiceIndex-AI-Powered-Invoice-Intelligence-Tool" target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 p-4 hover:border-[#2563EB] hover:bg-[#EFF6FF] transition-colors"><div className="flex items-center gap-2 text-xs font-bold text-[#080F24]"><Code2 className="w-4 h-4 text-[#155EEF]" /> Public GitHub repository <ExternalLink className="w-3 h-3 text-slate-400 ml-auto" /></div></a>
        <a href="https://github.com/mulukenmenberu/InvoiceIndex-AI-Powered-Invoice-Intelligence-Tool/blob/main/docs/architecture/ARCHITECTURE.md" target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 p-4 hover:border-[#2563EB] hover:bg-[#EFF6FF] transition-colors"><div className="flex items-center gap-2 text-xs font-bold text-[#080F24]"><Server className="w-4 h-4 text-[#155EEF]" /> Architecture overview <ExternalLink className="w-3 h-3 text-slate-400 ml-auto" /></div></a>
        <a href="/docs/hackathon/agent-toolkit-proof.md" className="rounded-2xl border border-slate-200 p-4 hover:border-[#2563EB] hover:bg-[#EFF6FF] transition-colors"><div className="flex items-center gap-2 text-xs font-bold text-[#080F24]"><ShieldCheck className="w-4 h-4 text-[#155EEF]" /> Agent Toolkit proof</div></a>
        <div className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center gap-2 text-xs font-bold text-[#080F24]"><Film className="w-4 h-4 text-[#155EEF]" /> Demo video <span className="ml-auto text-[10px] text-slate-400">Add link</span></div></div>
      </div>
    </section>

    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-3"><Coins className="w-5 h-5 text-[#155EEF] shrink-0" /><div><h2 className="text-lg font-extrabold text-[#080F24]">Cost and quota controls</h2><p className="mt-2 text-sm leading-7 text-[#52617A]">The Bedrock model is the largest variable cost. InvoiceIndex limits authenticated successful uploads to three per UTC day, excludes failed uploads, releases quota after failure or cancellation, and uses serverless S3, Lambda, API Gateway, and DynamoDB components that scale down when unused.</p></div></div>
    </section>
  </article>
);
