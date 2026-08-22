// Engine de precificação de tatuagem — funções puras, roda no client e no server.

export type MaterialCategory = 'ml' | 'unidade' | 'kit';

export interface Material {
  id: number;
  name: string;
  category: MaterialCategory;
  purchase_price: number;
  purchase_ml: number | null;    // ml do frasco (categoria ml)
  purchase_units: number | null; // unidades do pacote (categoria unidade)
  // kit: purchase_price é o custo fixo por sessão
}

export interface BomItem {
  material_id: number;
  ml?: number;  // categoria ml
  qty?: number; // categoria unidade e kit (kit normalmente qty=1)
}

export interface Profile {
  monthly_fixed_costs: number;
  desired_salary: number;
  monthly_hours: number;
  experience_mult: number; // 1.0 iniciante · 1.8 experiente · 2.5 muito experiente
  retouch_pct: number;     // provisão de retoque sobre o custo (%)
}

export interface ProjectInput {
  sessions: number;        // quantas sessões
  prep_min: number;        // preparo por sessão
  exec_min: number;        // execução por sessão
  finish_min: number;      // finalização por sessão
  art_hours: number;       // horas de arte/desenho (uma vez no projeto)
  style_mult: number;      // multiplicador de estilo/complexidade
  region_mult: number;     // multiplicador de região do corpo
  margin_pct: number;
  package_discount_pct: number; // desconto para projeto fechado
  bom: BomItem[];          // materiais POR SESSÃO
}

export const EXPERIENCE_LEVELS = [
  { label: 'Iniciante', mult: 1.0 },
  { label: 'Experiente', mult: 1.8 },
  { label: 'Muito experiente', mult: 2.5 }
];

export const STYLE_MULTS = [
  { label: 'Simples / fine line', mult: 1.0 },
  { label: 'Média (sombreado, lettering)', mult: 1.2 },
  { label: 'Complexa (realismo, colorida)', mult: 1.5 }
];

export const REGION_MULTS = [
  { label: 'Padrão (braço, perna, ombro)', mult: 1.0 },
  { label: 'Difícil (costela, pé, mão)', mult: 1.2 },
  { label: 'Muito difícil (pescoço, cabeça)', mult: 1.35 }
];

/** Custo unitário normalizado do material. */
export function unitCost(m: Material): number {
  if (m.category === 'ml') {
    const ml = m.purchase_ml || 0;
    return ml > 0 ? m.purchase_price / ml : 0; // R$/ml
  }
  if (m.category === 'unidade') {
    const units = m.purchase_units || 0;
    return units > 0 ? m.purchase_price / units : 0; // R$/un
  }
  return m.purchase_price; // kit: R$/sessão
}

export function bomItemCost(item: BomItem, material: Material): number {
  const uc = unitCost(material);
  if (material.category === 'ml') return (item.ml || 0) * uc;
  return (item.qty ?? 1) * uc;
}

export function hourlyRates(p: Profile) {
  const hours = p.monthly_hours > 0 ? p.monthly_hours : 1;
  return {
    labor: (p.desired_salary / hours) * (p.experience_mult || 1),
    overhead: p.monthly_fixed_costs / hours
  };
}

export interface PriceBreakdown {
  materialsPerSession: number;
  laborPerSession: number;
  overheadPerSession: number;
  sessionCost: number;      // custo de UMA sessão
  artCost: number;          // arte (projeto todo)
  retouch: number;          // provisão de retoque
  projectCost: number;      // custo total do projeto
  pricePerSession: (feePct: number) => number; // preço avulso por sessão
  priceProject: (feePct: number) => number;    // projeto fechado (com desconto de pacote)
}

export function price(proj: ProjectInput, materials: Map<number, Material>, profile: Profile): PriceBreakdown {
  const mat = proj.bom.reduce((s, item) => {
    const m = materials.get(item.material_id);
    return m ? s + bomItemCost(item, m) : s;
  }, 0);
  const rates = hourlyRates(profile);
  const skillMult = (proj.style_mult || 1) * (proj.region_mult || 1);
  const sessionHours = (proj.prep_min + proj.exec_min + proj.finish_min) / 60;
  // Multiplicadores de estilo/região incidem só na execução (preparo/finalização são padrão)
  const laborPerSession =
    ((proj.prep_min + proj.finish_min) / 60) * rates.labor +
    (proj.exec_min / 60) * rates.labor * skillMult;
  const overheadPerSession = sessionHours * rates.overhead;
  const sessionCost = mat + laborPerSession + overheadPerSession;

  const artCost = (proj.art_hours || 0) * rates.labor;
  const sessions = proj.sessions > 0 ? proj.sessions : 1;
  const baseCost = sessionCost * sessions + artCost;
  const retouch = baseCost * ((profile.retouch_pct || 0) / 100);
  const projectCost = baseCost + retouch;

  const withMargin = (v: number) => v * (1 + proj.margin_pct / 100);
  const channel = (v: number, feePct: number) => v / (1 - Math.min(feePct, 95) / 100);

  // Sessão avulsa: custo do projeto rateado por sessão, sem desconto
  const perSessionBase = withMargin(projectCost / sessions);
  // Projeto fechado: desconto de pacote sobre o total
  const projectBase = withMargin(projectCost) * (1 - (proj.package_discount_pct || 0) / 100);

  return {
    materialsPerSession: mat,
    laborPerSession,
    overheadPerSession,
    sessionCost,
    artCost,
    retouch,
    projectCost,
    pricePerSession: (feePct) => channel(perSessionBase, feePct),
    priceProject: (feePct) => channel(projectBase, feePct)
  };
}

/** Arredondamento psicológico: sobe para o próximo múltiplo de 10. */
export function psychRound(v: number): number {
  if (v <= 0) return 0;
  return Math.ceil(v / 10) * 10;
}

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Aceita "12,50" ou "12.50". */
export const parseNum = (s: string): number => {
  const n = parseFloat(String(s).trim().replace(',', '.'));
  return isNaN(n) ? 0 : n;
};
