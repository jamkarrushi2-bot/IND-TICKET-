import React from 'react';
import { CheckCircle2, Lock, Server } from 'lucide-react';
import { API_INTEGRATION_STEPS } from '../data/catalog';
import type { ProviderStatusResponse } from '../types/app';

export const ApiIntegrationGuide: React.FC<{ providerStatus: ProviderStatusResponse | null }> = ({
  providerStatus,
}) => {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-[#D4AF37] tracking-wide">AUTHORIZED API INTEGRATION GUIDE</p>
        <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">
          Connecting Real Booking APIs &amp; Payment Gateways
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-3xl">
          IND TICKET strictly enforces zero fake tickets and zero fake payment receipts. Follow these five steps to connect authorized partner credentials in server environment variables (Settings → Secrets).
        </p>
      </div>

      {/* Live Environment Readiness */}
      <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
          <Server className="w-4 h-4 text-[#D4AF37]" />
          <span>Live Server Environment Status</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(providerStatus?.providers || []).map((p) => (
            <div key={p.id} className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[#0B1F3A]">
                <span>{p.name}</span>
                {p.configured ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                )}
              </div>
              <p className="text-[11px] font-mono text-slate-500">{p.envKeys.join(' · ')}</p>
              <p className={`text-xs font-semibold ${p.configured ? 'text-emerald-700' : 'text-amber-700'}`}>
                {p.configured ? 'Configured & Active' : 'Demo Mode (Awaiting Secrets)'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Step by step cards */}
      <div className="space-y-4">
        {API_INTEGRATION_STEPS.map((item) => (
          <div key={item.step} className="border border-slate-200 rounded-xl p-6 bg-white space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                {item.step}. {item.title}
              </h2>
              <span className="font-mono text-xs text-slate-500">{item.envVars.join(' / ')}</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{item.instructions}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
