import { useState } from 'react';
import { useAppStore, type Intermediary, type IntermediaryType } from '@/store/appStore';
import { Plus, Search, X, Users, Mail, Phone, ExternalLink, Trash2 } from 'lucide-react';

const TYPES: IntermediaryType[] = ['broker', 'accountant', 'advisor', 'lawyer', 'bank', 'network', 'other'];
const TYPE_COLORS: Record<IntermediaryType, string> = { broker: '#2563eb', accountant: '#17b169', advisor: '#8b5cf6', lawyer: '#78716c', bank: '#d946ef', network: '#0ea5e9', other: '#999' };

export default function Intermediaries() {
  const { intermediaries, addIntermediary, removeIntermediary, addLog } = useAppStore();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'broker' as IntermediaryType, firm: '', email: '', phone: '', linkedin: '', location: '', specialisms: '', notes: '' });

  const filtered = intermediaries.filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.firm.toLowerCase().includes(search.toLowerCase()));

  const add = () => {
    if (!form.name.trim()) return;
    addIntermediary({
      id: crypto.randomUUID(), ...form, specialisms: form.specialisms.split(',').map(s => s.trim()).filter(Boolean),
      dealCount: 0, lastContact: '', createdAt: new Date().toISOString(),
    });
    addLog({ id: crypto.randomUUID(), action: `Added intermediary: ${form.name}`, detail: form.type, timestamp: new Date().toISOString(), type: 'success' });
    setForm({ name: '', type: 'broker', firm: '', email: '', phone: '', linkedin: '', location: '', specialisms: '', notes: '' });
    setShowAdd(false);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Intermediaries</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>Brokers, advisors, accountants, and other market participants</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary text-[13px]"><Plus size={13} /> Add</button>
      </div>

      <div className="relative mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search intermediaries..." className="input pl-9" />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <Users size={24} className="mx-auto mb-3" style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
          <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>{intermediaries.length === 0 ? 'No intermediaries yet. Add brokers, advisors, and accountants.' : 'No matches.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(i => (
            <div key={i.id} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[13px] font-semibold">{i.name}</p>
                  {i.firm && <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{i.firm}</p>}
                </div>
                <span className="badge" style={{ background: `${TYPE_COLORS[i.type]}10`, color: TYPE_COLORS[i.type] }}>{i.type}</span>
              </div>
              {i.location && <p className="text-[11px] mb-2" style={{ color: 'var(--text-tertiary)' }}>{i.location}</p>}
              {i.specialisms.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {i.specialisms.map(s => <span key={s} className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-alt)', color: 'var(--text-tertiary)' }}>{s}</span>)}
                </div>
              )}
              <div className="flex items-center gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-light)' }}>
                {i.email && <a href={`mailto:${i.email}`} className="p-1 rounded hover:bg-blue-50"><Mail size={12} style={{ color: 'var(--accent)' }} /></a>}
                {i.phone && <a href={`tel:${i.phone}`} className="p-1 rounded hover:bg-blue-50"><Phone size={12} style={{ color: 'var(--accent)' }} /></a>}
                {i.linkedin && <a href={i.linkedin} target="_blank" className="p-1 rounded hover:bg-blue-50"><ExternalLink size={12} style={{ color: 'var(--accent)' }} /></a>}
                <div className="flex-1" />
                <button onClick={() => removeIntermediary(i.id)} className="p-1 rounded hover:bg-red-50"><Trash2 size={12} style={{ color: 'var(--text-tertiary)' }} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add Intermediary</h2>
              <button onClick={() => setShowAdd(false)}><X size={16} style={{ color: 'var(--text-tertiary)' }} /></button>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Name *', key: 'name', placeholder: 'John Smith' },
                { label: 'Firm', key: 'firm', placeholder: 'Smith & Partners' },
                { label: 'Email', key: 'email', placeholder: 'john@smith.com' },
                { label: 'Phone', key: 'phone', placeholder: '+44 7...' },
                { label: 'LinkedIn', key: 'linkedin', placeholder: 'linkedin.com/in/...' },
                { label: 'Location', key: 'location', placeholder: 'London' },
                { label: 'Specialisms (comma-separated)', key: 'specialisms', placeholder: 'Technology, Healthcare' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>{f.label}</label>
                  <input value={(form as any)[f.key]} onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} className="input" placeholder={f.placeholder} />
                </div>
              ))}
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as IntermediaryType }))} className="input">{TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="btn-secondary text-[13px]">Cancel</button>
              <button onClick={add} disabled={!form.name.trim()} className="btn-primary text-[13px]">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
