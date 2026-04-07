import { useState, useCallback } from 'react';
import { useAppStore, parseRevenue, parseEmployees, scoreCompany } from '@/store/appStore';
import { Sparkles, Building2, Loader2, CheckCircle, AlertCircle, Search } from 'lucide-react';

export default function Enrichment() {
  const { companies, updateCompany, addLog, config } = useAppStore();
  const [enriching, setEnriching] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<'all' | 'unenriched' | 'enriched'>('all');
  const [batchRunning, setBatchRunning] = useState(false);
  const [search, setSearch] = useState('');

  const unenriched = companies.filter(c => !c.enrichedAt);
  const enriched = companies.filter(c => c.enrichedAt);
  const display = (filter === 'unenriched' ? unenriched : filter === 'enriched' ? enriched : companies)
    .filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()));

  const enrichViaAPI = useCallback(async (id: string) => {
    const c = companies.find(co => co.id === id);
    if (!c) return;

    setEnriching(prev => new Set(prev).add(id));

    try {
      let profile: any = null;
      let officers: any = null;

      // If we have a CH number and API key, do real enrichment
      if (c.companiesHouseNumber && config.companiesHouseKey) {
        const [profileResp, officersResp] = await Promise.all([
          fetch('/api/companies-house', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'profile', companyNumber: c.companiesHouseNumber }),
          }),
          fetch('/api/companies-house', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'officers', companyNumber: c.companiesHouseNumber }),
          }),
        ]);
        profile = await profileResp.json();
        officers = await officersResp.json();
      } else if (!c.companiesHouseNumber && config.companiesHouseKey) {
        // Search by name first
        const searchResp = await fetch('/api/companies-house', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'search', query: c.name }),
        });
        const searchData = await searchResp.json();
        const match = searchData.items?.[0];
        if (match) {
          const [pResp, oResp] = await Promise.all([
            fetch('/api/companies-house', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'profile', companyNumber: match.company_number }),
            }),
            fetch('/api/companies-house', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'officers', companyNumber: match.company_number }),
            }),
          ]);
          profile = await pResp.json();
          officers = await oResp.json();
          updateCompany(id, { companiesHouseNumber: match.company_number });
        }
      }

      const patch: Record<string, any> = { enrichedAt: new Date().toISOString(), source: 'companies-house' };

      if (profile && !profile.error) {
        const addr = profile.registered_office_address || {};
        patch.registeredAddress = [addr.address_line_1, addr.address_line_2, addr.locality, addr.region, addr.postal_code].filter(Boolean).join(', ');
        patch.location = patch.location || [addr.locality, addr.region].filter(Boolean).join(', ') || c.location;
        patch.postcode = addr.postal_code || c.postcode;
        patch.incorporatedDate = profile.date_of_creation || c.incorporatedDate;
        patch.companyType = profile.type || c.companyType;
        patch.companyStatus = profile.company_status || c.companyStatus;
        if (profile.sic_codes) patch.sicCodes = profile.sic_codes;
        if (profile.has_charges !== undefined) patch.description = `${c.description}\nCharges: ${profile.has_charges ? 'Yes' : 'No'}`.trim();

        // Parse accounts for revenue/employees if available
        const accts = profile.accounts;
        if (accts?.last_accounts?.type) {
          patch.lastFilingDate = accts.last_accounts.made_up_to || '';
        }
      }

      if (officers?.items?.length) {
        const active = officers.items.filter((o: any) => !o.resigned_on);
        const director = active.find((o: any) => o.officer_role === 'director') || active[0];
        if (director) {
          patch.ownerName = director.name || c.ownerName;
          patch.ownerRole = director.officer_role || c.ownerRole;
          patch.ownerAppointedDate = director.appointed_on || '';
        }
      }

      // If no API results, keep existing data + mark enriched
      if (!profile || profile.error) {
        patch.source = 'manual';
      }

      // Recalculate score with new data
      const updated = { ...c, ...patch };
      if (patch.revenue) updated.revenueNum = parseRevenue(patch.revenue);
      if (patch.employees) updated.employeesNum = parseEmployees(patch.employees);
      patch.score = scoreCompany(updated as any, config);

      updateCompany(id, patch);
      addLog({ id: crypto.randomUUID(), action: `Enriched: ${c.name}`, detail: `Score: ${patch.score}${profile && !profile.error ? ' (via Companies House)' : ' (manual)'}`, timestamp: new Date().toISOString(), type: 'success' });
    } catch (err: any) {
      addLog({ id: crypto.randomUUID(), action: `Enrichment failed: ${c.name}`, detail: err.message, timestamp: new Date().toISOString(), type: 'error' });
    }

    setEnriching(prev => { const s = new Set(prev); s.delete(id); return s; });
  }, [companies, config, updateCompany, addLog]);

  const enrichBatch = async () => {
    setBatchRunning(true);
    const batch = unenriched.slice(0, 20);
    for (const c of batch) {
      await enrichViaAPI(c.id);
      await new Promise(r => setTimeout(r, 300)); // rate limit
    }
    setBatchRunning(false);
    addLog({ id: crypto.randomUUID(), action: `Batch enrichment complete`, detail: `${batch.length} companies`, timestamp: new Date().toISOString(), type: 'success' });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Enrichment</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            {enriched.length} enriched · {unenriched.length} pending
            {!config.companiesHouseKey && ' · ⚠ Add CH API key in Settings for real data'}
          </p>
        </div>
        <button onClick={enrichBatch} disabled={unenriched.length === 0 || batchRunning} className="btn-primary text-[12px]">
          {batchRunning ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
          Enrich all ({unenriched.length})
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        <div className="flex gap-px p-0.5 rounded-lg" style={{ background: 'var(--border-light)' }}>
          {(['all', 'unenriched', 'enriched'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className="px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors"
              style={{ background: filter === f ? 'var(--bg)' : 'transparent', color: filter === f ? 'var(--text-primary)' : 'var(--text-tertiary)', boxShadow: filter === f ? '0 1px 2px rgba(0,0,0,0.05)' : 'none' }}>
              {f} ({f === 'all' ? companies.length : f === 'unenriched' ? unenriched.length : enriched.length})
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter..." className="input pl-7 text-[12px]" />
        </div>
      </div>

      {display.length === 0 ? (
        <div className="card p-10 text-center">
          <Sparkles size={20} className="mx-auto mb-2" style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
          <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>No companies to show.</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {display.map(c => {
            const isEnriching = enriching.has(c.id);
            return (
              <div key={c.id} className="card p-3.5 flex items-center gap-3">
                <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: c.enrichedAt ? '#17b16910' : 'var(--bg-alt)' }}>
                  {c.enrichedAt ? <CheckCircle size={13} color="#17b169" /> : <Building2 size={13} style={{ color: 'var(--text-tertiary)' }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium truncate">{c.name}</p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-tertiary)' }}>
                    {c.sector}{c.location ? ` · ${c.location}` : ''}
                    {c.enrichedAt && ` · CH: ${c.companiesHouseNumber || '—'} · Owner: ${c.ownerName || '—'}`}
                    {c.enrichedAt && c.incorporatedDate && ` · Est. ${c.incorporatedDate.split('-')[0]}`}
                  </p>
                </div>
                {c.enrichedAt ? (
                  <span className="text-[12px] font-bold mono flex-shrink-0" style={{ color: c.score >= 70 ? '#17b169' : c.score >= 40 ? '#f5a623' : 'var(--text-tertiary)' }}>
                    {c.score}/100
                  </span>
                ) : (
                  <button onClick={() => enrichViaAPI(c.id)} disabled={isEnriching || batchRunning} className="btn-secondary text-[11px] py-1 px-2 flex-shrink-0">
                    {isEnriching ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                    Enrich
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
