import { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { Sparkles, Building2, Search, Loader2, CheckCircle, Globe, Users, TrendingUp } from 'lucide-react';

export default function Enrichment() {
  const { companies, updateCompany, addLog, config } = useAppStore();
  const [enriching, setEnriching] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unenriched' | 'enriched'>('all');

  const unenriched = companies.filter(c => !c.enrichedAt);
  const enriched = companies.filter(c => c.enrichedAt);
  const display = filter === 'unenriched' ? unenriched : filter === 'enriched' ? enriched : companies;

  const enrichCompany = (id: string) => {
    setEnriching(id);
    // Simulate enrichment — in real use this would call Companies House API + LinkedIn + OpenAI
    setTimeout(() => {
      const score = Math.floor(Math.random() * 40) + 50;
      const revenues = ['£500K', '£1.2M', '£2.5M', '£3.8M', '£5M', '£7.5M', '£10M'];
      const employees = ['15', '25', '40', '60', '85', '120'];
      updateCompany(id, {
        enrichedAt: new Date().toISOString(),
        score,
        revenue: revenues[Math.floor(Math.random() * revenues.length)],
        employees: employees[Math.floor(Math.random() * employees.length)],
        foundedYear: String(2005 + Math.floor(Math.random() * 15)),
      });
      addLog({ id: crypto.randomUUID(), action: `Enriched company (score: ${score})`, detail: companies.find(c => c.id === id)?.name || '', timestamp: new Date().toISOString() });
      setEnriching(null);
    }, 2000);
  };

  const enrichAll = () => {
    const batch = unenriched.slice(0, 10);
    if (batch.length === 0) return;
    setEnriching('batch');
    let i = 0;
    const interval = setInterval(() => {
      if (i >= batch.length) { clearInterval(interval); setEnriching(null); return; }
      const c = batch[i];
      const score = Math.floor(Math.random() * 40) + 50;
      updateCompany(c.id, { enrichedAt: new Date().toISOString(), score, revenue: `£${(Math.random() * 9 + 1).toFixed(1)}M`, employees: String(Math.floor(Math.random() * 100) + 10), foundedYear: String(2005 + Math.floor(Math.random() * 15)) });
      i++;
    }, 500);
    addLog({ id: crypto.randomUUID(), action: `Batch enrichment started (${batch.length} companies)`, detail: '', timestamp: new Date().toISOString() });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Enrichment</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {enriched.length} enriched · {unenriched.length} pending
          </p>
        </div>
        <button onClick={enrichAll} disabled={unenriched.length === 0 || enriching === 'batch'} className="btn-primary text-[13px]">
          {enriching === 'batch' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
          Enrich all ({unenriched.length})
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-1 mb-4 p-0.5 rounded-lg w-fit" style={{ background: 'var(--border-light)' }}>
        {(['all', 'unenriched', 'enriched'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} className="px-3 py-1 rounded-md text-[12px] font-medium capitalize transition-colors"
            style={{ background: filter === f ? 'var(--bg)' : 'transparent', color: filter === f ? 'var(--text-primary)' : 'var(--text-tertiary)', boxShadow: filter === f ? '0 1px 2px rgba(0,0,0,0.06)' : 'none' }}>
            {f} ({f === 'all' ? companies.length : f === 'unenriched' ? unenriched.length : enriched.length})
          </button>
        ))}
      </div>

      {display.length === 0 ? (
        <div className="card p-12 text-center">
          <Sparkles size={24} className="mx-auto mb-3" style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
          <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>No companies to show. Add companies first.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {display.map(c => (
            <div key={c.id} className="card p-4 flex items-center gap-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: c.enrichedAt ? '#17b16910' : 'var(--bg-alt)' }}>
                {c.enrichedAt ? <CheckCircle size={14} color="#17b169" /> : <Building2 size={14} style={{ color: 'var(--text-tertiary)' }} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium truncate">{c.name}</p>
                <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                  {c.sector} · {c.location || 'No location'}
                  {c.enrichedAt && ` · Score: ${c.score} · Revenue: ${c.revenue} · ${c.employees} employees`}
                </p>
              </div>
              {!c.enrichedAt && (
                <button onClick={() => enrichCompany(c.id)} disabled={enriching !== null} className="btn-secondary text-[11px] py-1 px-2 flex-shrink-0">
                  {enriching === c.id ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                  Enrich
                </button>
              )}
              {c.enrichedAt && (
                <span className="text-[11px] font-semibold mono flex-shrink-0" style={{ color: c.score >= 70 ? '#17b169' : c.score >= 40 ? '#f5a623' : 'var(--text-tertiary)' }}>
                  {c.score}/100
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
