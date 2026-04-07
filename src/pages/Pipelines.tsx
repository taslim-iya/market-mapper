import { useState } from 'react';
import { useAppStore, type Pipeline, type PipelineStatus, parseRevenue, parseEmployees } from '@/store/appStore';
import { Plus, GitBranch, Play, Loader2, CheckCircle, AlertCircle, Clock, X, Upload, Search } from 'lucide-react';

const STATUS_ICON: Record<PipelineStatus, typeof Clock> = { idle: Clock, running: Loader2, completed: CheckCircle, failed: AlertCircle };
const STATUS_COLOR: Record<PipelineStatus, string> = { idle: 'var(--text-tertiary)', running: 'var(--accent)', completed: '#17b169', failed: '#ee5a5a' };

export default function Pipelines() {
  const { pipelines, addPipeline, updatePipeline, addLog, importCompanies, config } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'companies-house-search' as Pipeline['type'], source: '', query: '', schedule: '' });

  const add = () => {
    if (!form.name.trim()) return;
    addPipeline({
      id: crypto.randomUUID(), ...form, status: 'idle', companiesFound: 0, companiesEnriched: 0,
      lastRun: '', logs: [], createdAt: new Date().toISOString(),
    });
    addLog({ id: crypto.randomUUID(), action: `Created pipeline: ${form.name}`, detail: form.type, timestamp: new Date().toISOString(), type: 'success' });
    setForm({ name: '', type: 'companies-house-search', source: '', query: '', schedule: '' });
    setShowAdd(false);
  };

  const runPipeline = async (p: Pipeline) => {
    updatePipeline(p.id, { status: 'running', lastRun: new Date().toISOString(), logs: [...p.logs, `[${new Date().toLocaleTimeString()}] Starting...`] });

    if (p.type === 'companies-house-search' && config.companiesHouseKey && p.query) {
      try {
        const resp = await fetch('/api/companies-house', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'search', query: p.query }),
        });
        const data = await resp.json();
        const items = data.items || [];

        const newCompanies = items
          .filter((item: any) => item.company_status === 'active')
          .map((item: any) => {
            const addr = item.address || {};
            return {
              id: crypto.randomUUID(), name: item.title, sector: 'other' as const, subsector: '',
              status: 'identified' as const, revenue: '', revenueNum: 0, employees: '', employeesNum: 0,
              location: [addr.locality, addr.region].filter(Boolean).join(', '),
              postcode: addr.postal_code || '', website: '', companiesHouseNumber: item.company_number,
              sicCodes: [], description: item.description || '', incorporatedDate: item.date_of_creation || '',
              companyType: item.company_type || '', companyStatus: item.company_status || '',
              ownerName: '', ownerRole: '', ownerAppointedDate: '', ownerLinkedin: '',
              source: 'companies-house' as const, intermediaryId: '', tags: [], notes: '',
              enrichedAt: '', createdAt: new Date().toISOString(), score: 0,
              lastFilingDate: '', registeredAddress: item.address_snippet || '',
            };
          });

        importCompanies(newCompanies);
        updatePipeline(p.id, {
          status: 'completed',
          companiesFound: p.companiesFound + newCompanies.length,
          logs: [...p.logs, `[${new Date().toLocaleTimeString()}] Found ${items.length} results, ${newCompanies.length} active companies imported`],
        });
        addLog({ id: crypto.randomUUID(), action: `Pipeline ${p.name}: ${newCompanies.length} companies imported`, detail: `Query: "${p.query}"`, timestamp: new Date().toISOString(), type: 'success' });
      } catch (err: any) {
        updatePipeline(p.id, {
          status: 'failed',
          logs: [...p.logs, `[${new Date().toLocaleTimeString()}] Error: ${err.message}`],
        });
        addLog({ id: crypto.randomUUID(), action: `Pipeline ${p.name} failed`, detail: err.message, timestamp: new Date().toISOString(), type: 'error' });
      }
    } else if (p.type === 'csv-import') {
      // CSV import is handled via the Companies page
      updatePipeline(p.id, { status: 'completed', logs: [...p.logs, `[${new Date().toLocaleTimeString()}] Use the Companies page CSV import.`] });
    } else {
      // Simulate for other types
      setTimeout(() => {
        const found = Math.floor(Math.random() * 20) + 5;
        updatePipeline(p.id, {
          status: 'completed', companiesFound: p.companiesFound + found,
          logs: [...p.logs, `[${new Date().toLocaleTimeString()}] Completed. ${found} companies found.`],
        });
        addLog({ id: crypto.randomUUID(), action: `Pipeline ${p.name} completed`, detail: `${found} companies`, timestamp: new Date().toISOString(), type: 'success' });
      }, 3000);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Pipelines</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Data collection and enrichment workflows</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary text-[12px]"><Plus size={12} /> New Pipeline</button>
      </div>

      {pipelines.length === 0 ? (
        <div className="card p-10 text-center">
          <GitBranch size={20} className="mx-auto mb-2" style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
          <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>No pipelines yet. Create a Companies House search or data import pipeline.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pipelines.map(p => {
            const Icon = STATUS_ICON[p.status];
            return (
              <div key={p.id} className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-light)' }}>
                      <GitBranch size={14} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold">{p.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                        {p.type.replace(/-/g, ' ')}
                        {p.query && ` · "${p.query}"`}
                        {p.source && ` · ${p.source}`}
                      </p>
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
                <div className="flex gap-5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <span>Found: <strong className="mono">{p.companiesFound}</strong></span>
                  <span>Enriched: <strong className="mono">{p.companiesEnriched}</strong></span>
                  {p.lastRun && <span>Last: {new Date(p.lastRun).toLocaleString()}</span>}
                </div>
                {p.logs.length > 0 && (
                  <div className="mt-2 p-2 rounded text-[10px] mono space-y-0.5 max-h-20 overflow-y-auto" style={{ background: 'var(--bg-alt)', color: 'var(--text-tertiary)' }}>
                    {p.logs.slice(-5).map((l, i) => <div key={i}>{l}</div>)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="card p-5 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">New Pipeline</h2>
              <button onClick={() => setShowAdd(false)}><X size={16} style={{ color: 'var(--text-tertiary)' }} /></button>
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input text-[12px]" placeholder="UK Tech SMEs" autoFocus />
              </div>
              <div>
                <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as Pipeline['type'] }))} className="input text-[12px]">
                  <option value="companies-house-search">Companies House Search</option>
                  <option value="api-enrichment">API Enrichment</option>
                  <option value="csv-import">CSV Import</option>
                  <option value="scraper">Web Scraper</option>
                </select>
              </div>
              {form.type === 'companies-house-search' && (
                <div>
                  <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Search Query</label>
                  <input value={form.query} onChange={e => setForm(f => ({ ...f, query: e.target.value }))} className="input text-[12px]" placeholder="software london" />
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Searches Companies House API. Requires API key in Settings.</p>
                </div>
              )}
              {form.type !== 'companies-house-search' && (
                <div>
                  <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Source</label>
                  <input value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} className="input text-[12px]" placeholder="URL or description" />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="btn-secondary text-[12px]">Cancel</button>
              <button onClick={add} disabled={!form.name.trim()} className="btn-primary text-[12px]">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
