import { useState } from 'react';
import { useAppStore, type Pipeline, type PipelineStatus } from '@/store/appStore';
import { Plus, GitBranch, Play, Square, Loader2, CheckCircle, AlertCircle, Clock, X } from 'lucide-react';

const STATUS_ICON: Record<PipelineStatus, typeof Clock> = { idle: Clock, running: Loader2, completed: CheckCircle, failed: AlertCircle };
const STATUS_COLOR: Record<PipelineStatus, string> = { idle: 'var(--text-tertiary)', running: 'var(--accent)', completed: '#17b169', failed: '#ee5a5a' };

export default function Pipelines() {
  const { pipelines, addPipeline, updatePipeline, addLog, importCompanies } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'scraper' as Pipeline['type'], source: '', schedule: '' });

  const add = () => {
    if (!form.name.trim()) return;
    addPipeline({
      id: crypto.randomUUID(), ...form, status: 'idle', companiesFound: 0, companiesEnriched: 0,
      lastRun: '', config: {}, createdAt: new Date().toISOString(),
    });
    addLog({ id: crypto.randomUUID(), action: `Created pipeline: ${form.name}`, detail: form.type, timestamp: new Date().toISOString() });
    setForm({ name: '', type: 'scraper', source: '', schedule: '' });
    setShowAdd(false);
  };

  const runPipeline = (p: Pipeline) => {
    updatePipeline(p.id, { status: 'running', lastRun: new Date().toISOString() });
    addLog({ id: crypto.randomUUID(), action: `Started pipeline: ${p.name}`, detail: '', timestamp: new Date().toISOString() });
    // Simulate pipeline completion
    setTimeout(() => {
      const found = Math.floor(Math.random() * 30) + 5;
      updatePipeline(p.id, { status: 'completed', companiesFound: p.companiesFound + found, companiesEnriched: p.companiesEnriched + Math.floor(found * 0.7) });
      addLog({ id: crypto.randomUUID(), action: `Pipeline completed: ${p.name}`, detail: `${found} companies found`, timestamp: new Date().toISOString() });
    }, 3000);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Pipelines</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>Data collection and enrichment pipelines</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary text-[13px]"><Plus size={13} /> New Pipeline</button>
      </div>

      {pipelines.length === 0 ? (
        <div className="card p-12 text-center">
          <GitBranch size={24} className="mx-auto mb-3" style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
          <p className="text-[13px] mb-1" style={{ color: 'var(--text-tertiary)' }}>No pipelines yet.</p>
          <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>Create scrapers, CSV importers, or API enrichment flows.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pipelines.map(p => {
            const Icon = STATUS_ICON[p.status];
            return (
              <div key={p.id} className="card p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-light)' }}>
                      <GitBranch size={14} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold">{p.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{p.type} · {p.source || 'No source configured'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge" style={{ background: `${STATUS_COLOR[p.status]}10`, color: STATUS_COLOR[p.status] }}>
                      <Icon size={10} className={p.status === 'running' ? 'animate-spin' : ''} /> {p.status}
                    </span>
                    {p.status !== 'running' && (
                      <button onClick={() => runPipeline(p)} className="btn-secondary text-[11px] py-1 px-2">
                        <Play size={11} /> Run
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex gap-6 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  <span>Found: <strong className="mono">{p.companiesFound}</strong></span>
                  <span>Enriched: <strong className="mono">{p.companiesEnriched}</strong></span>
                  {p.lastRun && <span>Last run: {new Date(p.lastRun).toLocaleString()}</span>}
                  {p.schedule && <span>Schedule: {p.schedule}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">New Pipeline</h2>
              <button onClick={() => setShowAdd(false)}><X size={16} style={{ color: 'var(--text-tertiary)' }} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="UK Tech Companies Scraper" autoFocus />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as Pipeline['type'] }))} className="input">
                  <option value="scraper">Web Scraper</option>
                  <option value="csv-import">CSV Import</option>
                  <option value="api-enrichment">API Enrichment</option>
                  <option value="manual-research">Manual Research</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Source URL / Endpoint</label>
                <input value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} className="input" placeholder="https://..." />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Schedule (optional)</label>
                <input value={form.schedule} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} className="input" placeholder="Daily at 4am" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="btn-secondary text-[13px]">Cancel</button>
              <button onClick={add} disabled={!form.name.trim()} className="btn-primary text-[13px]">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
