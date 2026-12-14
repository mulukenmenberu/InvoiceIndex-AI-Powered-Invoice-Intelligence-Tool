import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';

interface PricingSectionProps {
  onOpenDemo: () => void;
  onNavigateDashboard: () => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({ onOpenDemo, onNavigateDashboard }) => {
  const [annualBilling, setAnnualBilling] = useState(true);

  const plans = [
    {
      name: 'Free Community',
      badge: 'Open Source',
      price: '$0',
      period: 'forever',
      description: 'Ideal for individuals, open-source developers, and small pilots exploring AI extraction.',
      features: [
        'Up to 50 invoices / month',
        'PDF, PNG, JPG file support',
        'Standard Bedrock AI extraction',
        'Basic keyword & content search',
        'Community Discord & GitHub support',
      ],
      ctaText: 'Start for Free',
      ctaStyle: 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50',
      action: onNavigateDashboard,
      popular: false,
    },
    {
      name: 'Pro Team',
      badge: 'Most Popular',
      price: annualBilling ? '$49' : '$59',
      period: 'per month',
      description: 'For growing finance and AP teams needing fast deep search and automated line item exports.',
      features: [
        'Up to 1,500 invoices / month',
        'Deep line-item & tax breakdown',
        'Sub-second semantic content search',
        'Batch invoice drag & drop upload',
        'REST API & Webhook integrations',
        'Priority email & ticket support',
      ],
      ctaText: 'Get Started with Pro',
      ctaStyle: 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm',
      action: onNavigateDashboard,
      popular: true,
    },
    {
      name: 'Enterprise',
      badge: 'Dedicated VPC',
      price: 'Custom',
      period: 'tailored pricing',
      description: 'For enterprise organizations requiring dedicated AWS VPC deployment, custom LLMs, and SLAs.',
      features: [
        'Unlimited invoices & storage',
        'Custom Bedrock model fine-tuning',
        'Enterprise SSO / SAML integration',
        'Dedicated Solutions Architect & 99.9% SLA',
      ],
      ctaText: 'Contact Sales',
      ctaStyle: 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50',
      action: onOpenDemo,
      popular: false,
    },
  ];

  return (
    <section id="pricing" className="py-24 relative bg-subtle-stripes border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-slate-800" />
            <span>Transparent Pricing</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Predictable Plans for Every Stage
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Start free, scale effortlessly. Deploy as a managed cloud service or self-host.
          </p>

          {/* Billing Switch */}
          <div className="mt-8 inline-flex items-center gap-3 p-1.5 bg-slate-100 rounded-full border border-slate-200">
            <button
              onClick={() => setAnnualBilling(false)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all ${
                !annualBilling ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setAnnualBilling(true)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 ${
                annualBilling ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Annual Billing</span>
              <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan, idx) => (
            <div
              key={idx}
              className={`relative rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 ${
                plan.popular
                  ? 'bg-white border-2 border-slate-900 ring-4 ring-slate-900/5 shadow-xl scale-[1.02] z-10'
                  : 'bg-white border border-slate-200/90 shadow-sm hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-base font-bold text-slate-900">{plan.name}</span>
                  <span
                    className={`text-[11px] font-semibold px-3 py-1 rounded-full ${
                      plan.popular
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 my-4">
                  <span className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight font-mono">
                    {plan.price}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">{plan.period}</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-6">
                  {plan.description}
                </p>

                <div className="pt-6 border-t border-slate-100 space-y-3 mb-8">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    What's included:
                  </div>
                  {plan.features.map((feature, fIdx) => (
                    <div key={fIdx} className="flex items-start gap-2.5 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </div>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={plan.action}
                className={`w-full py-3 rounded-full text-xs font-bold transition-all duration-200 active:scale-95 ${plan.ctaStyle}`}
              >
                {plan.ctaText}
              </button>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
