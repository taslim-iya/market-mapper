import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/* ── Types ── */
export type CompanyStatus = 'identified' | 'researched' | 'contacted' | 'engaged' | 'passed';
export type CompanySector = 'technology' | 'healthcare' | 'manufacturing' | 'services' | 'retail' | 'construction' | 'logistics' | 'education' | 'financial' | 'other';
export type IntermediaryType = 'broker' | 'accountant' | 'advisor' | 'lawyer' | 'bank' | 'network' | 'other';
export type EnrichmentSource = 'companies-house' | 'linkedin' | 'manual' | 'scraper' | 'csv-import';
export type PipelineStatus = 'idle' | 'running' | 'completed' | 'failed';

export interface Company {
  id: string;
  name: string;
  sector: CompanySector;
  subsector: string;
  status: CompanyStatus;
  revenue: string;
  revenueNum: number; // parsed number for scoring
  employees: string;
  employeesNum: number;
  location: string;
  postcode: string;
  website: string;
  companiesHouseNumber: string;
  sicCodes: string[];
  description: string;
  incorporatedDate: string;
  companyType: string;
  companyStatus: string; // active, dissolved, etc
  ownerName: string;
  ownerRole: string;
  ownerAppointedDate: string;
  ownerLinkedin: string;
  source: EnrichmentSource;
  intermediaryId: string;
  tags: string[];
  notes: string;
  enrichedAt: string;
  createdAt: string;
  score: number;
  lastFilingDate: string;
  registeredAddress: string;
}

export interface Intermediary {
  id: string;
  name: string;
  type: IntermediaryType;
  firm: string;
  email: string;
  phone: string;
  linkedin: string;
  location: string;
  specialisms: string[];
  companiesReferred: string[]; // company IDs
  dealCount: number;
  lastContact: string;
  notes: string;
  createdAt: string;
}

export interface Pipeline {
  id: string;
  name: string;
  type: 'scraper' | 'csv-import' | 'api-enrichment' | 'companies-house-search';
  status: PipelineStatus;
  source: string;
  query: string; // search query for CH search
  companiesFound: number;
  companiesEnriched: number;
  lastRun: string;
  schedule: string;
  logs: string[];
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface Config {
  companiesHouseKey: string;
  openaiKey: string;
  defaultSectors: CompanySector[];
  targetRevenue: { min: number; max: number };
  targetEmployees: { min: number; max: number };
  targetLocations: string[];
  targetSicCodes: string[];
  scoringWeights: { revenue: number; employees: number; location: number; age: number; sector: number };
}

/* ── Scoring ── */
export function scoreCompany(c: Company, config: Config): number {
  const w = config.scoringWeights;
  let total = 0;
  let maxPossible = 0;

  // Revenue score (0-30)
  if (w.revenue > 0) {
    maxPossible += 30;
    if (c.revenueNum > 0) {
      const min = config.targetRevenue.min || 500000;
      const max = config.targetRevenue.max || 10000000;
      if (c.revenueNum >= min && c.revenueNum <= max) total += 30;
      else if (c.revenueNum >= min * 0.5 && c.revenueNum <= max * 1.5) total += 15;
      else total += 5;
    }
  }

  // Employee score (0-20)
  if (w.employees > 0) {
    maxPossible += 20;
    if (c.employeesNum > 0) {
      const min = config.targetEmployees.min || 10;
      const max = config.targetEmployees.max || 100;
      if (c.employeesNum >= min && c.employeesNum <= max) total += 20;
      else if (c.employeesNum >= min * 0.5 && c.employeesNum <= max * 1.5) total += 10;
      else total += 3;
    }
  }

  // Location score (0-20)
  if (w.location > 0) {
    maxPossible += 20;
    if (c.location && config.targetLocations.length > 0) {
      const loc = c.location.toLowerCase();
      if (config.targetLocations.some(t => loc.includes(t.toLowerCase()))) total += 20;
      else total += 5;
    } else if (!config.targetLocations.length) {
      total += 10; // neutral if no location preference
    }
  }

  // Company age score (0-15) — prefer established businesses
  if (w.age > 0) {
    maxPossible += 15;
    if (c.incorporatedDate) {
      const age = new Date().getFullYear() - new Date(c.incorporatedDate).getFullYear();
      if (age >= 5 && age <= 25) total += 15;
      else if (age >= 3) total += 10;
      else total += 3;
    }
  }

  // Sector match (0-15)
  if (w.sector > 0) {
    maxPossible += 15;
    if (config.defaultSectors.includes(c.sector)) total += 15;
    else total += 5;
  }

  return maxPossible > 0 ? Math.round((total / maxPossible) * 100) : 0;
}

/* ── Parse revenue string to number ── */
export function parseRevenue(s: string): number {
  if (!s) return 0;
  const cleaned = s.replace(/[£$€,\s]/g, '').toLowerCase();
  const multipliers: Record<string, number> = { k: 1000, m: 1000000, b: 1000000000 };
  for (const [suffix, mult] of Object.entries(multipliers)) {
    if (cleaned.endsWith(suffix)) return parseFloat(cleaned.slice(0, -1)) * mult;
  }
  return parseFloat(cleaned) || 0;
}

export function parseEmployees(s: string): number {
  if (!s) return 0;
  return parseInt(s.replace(/[^\d]/g, ''), 10) || 0;
}

interface AppState {
  companies: Company[];
  intermediaries: Intermediary[];
  pipelines: Pipeline[];
  logs: ActivityLog[];
  config: Config;
  selectedCompanyId: string | null;
  addCompany: (c: Company) => void;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  removeCompany: (id: string) => void;
  addIntermediary: (i: Intermediary) => void;
  updateIntermediary: (id: string, patch: Partial<Intermediary>) => void;
  removeIntermediary: (id: string) => void;
  addPipeline: (p: Pipeline) => void;
  updatePipeline: (id: string, patch: Partial<Pipeline>) => void;
  addLog: (l: ActivityLog) => void;
  updateConfig: (patch: Partial<Config>) => void;
  importCompanies: (companies: Company[]) => void;
  setSelectedCompany: (id: string | null) => void;
  rescoreAll: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      companies: [],
      intermediaries: [],
      pipelines: [],
      logs: [],
      selectedCompanyId: null,
      config: {
        companiesHouseKey: '',
        openaiKey: '',
        defaultSectors: ['technology', 'services', 'healthcare'],
        targetRevenue: { min: 1000000, max: 10000000 },
        targetEmployees: { min: 10, max: 100 },
        targetLocations: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Bristol'],
        targetSicCodes: [],
        scoringWeights: { revenue: 1, employees: 1, location: 1, age: 1, sector: 1 },
      },

      addCompany: (c) => set((s) => {
        const scored = { ...c, score: scoreCompany(c, s.config) };
        return { companies: [...s.companies, scored] };
      }),
      updateCompany: (id, patch) => set((s) => ({
        companies: s.companies.map(c => {
          if (c.id !== id) return c;
          const updated = { ...c, ...patch };
          if (patch.revenueNum !== undefined || patch.employeesNum !== undefined || patch.location !== undefined || patch.incorporatedDate !== undefined || patch.sector !== undefined) {
            updated.score = scoreCompany(updated, s.config);
          }
          return updated;
        }),
      })),
      removeCompany: (id) => set((s) => ({ companies: s.companies.filter(c => c.id !== id) })),

      addIntermediary: (i) => set((s) => ({ intermediaries: [...s.intermediaries, i] })),
      updateIntermediary: (id, patch) => set((s) => ({ intermediaries: s.intermediaries.map(i => i.id === id ? { ...i, ...patch } : i) })),
      removeIntermediary: (id) => set((s) => ({ intermediaries: s.intermediaries.filter(i => i.id !== id) })),

      addPipeline: (p) => set((s) => ({ pipelines: [...s.pipelines, p] })),
      updatePipeline: (id, patch) => set((s) => ({ pipelines: s.pipelines.map(p => p.id === id ? { ...p, ...patch } : p) })),

      addLog: (l) => set((s) => ({ logs: [l, ...s.logs].slice(0, 500) })),
      updateConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),
      importCompanies: (companies) => set((s) => {
        const scored = companies.map(c => ({ ...c, score: scoreCompany(c, s.config) }));
        return { companies: [...s.companies, ...scored] };
      }),
      setSelectedCompany: (id) => set({ selectedCompanyId: id }),
      rescoreAll: () => set((s) => ({
        companies: s.companies.map(c => ({ ...c, score: scoreCompany(c, s.config) })),
      })),
    }),
    { name: 'market-mapper-store' }
  )
);
