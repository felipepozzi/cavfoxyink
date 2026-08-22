import db from './db';
import type { Material, BomItem, Profile } from './calc';

export interface Channel { id: number; name: string; fee_pct: number }

export function getProfile(): Profile & { onboarded: number } {
  return db.prepare('SELECT * FROM profile WHERE id=1').get() as any;
}

export function getChannels(): Channel[] {
  return db.prepare('SELECT * FROM channels ORDER BY fee_pct, name').all() as any;
}

export function getMaterials(includeArchived = false): Material[] {
  return db
    .prepare(`SELECT * FROM materials WHERE archived <= ? ORDER BY category, name`)
    .all(includeArchived ? 1 : 0) as any;
}

export interface ProjectRow {
  id: number; name: string; photo: string | null;
  sessions: number; prep_min: number; exec_min: number; finish_min: number;
  art_hours: number; autoral: number; style_mult: number; region_mult: number;
  margin_pct: number; package_discount_pct: number;
  channel_id: number | null; notes: string | null;
}

export function getProjects(): ProjectRow[] {
  return db.prepare('SELECT * FROM projects ORDER BY name').all() as any;
}

export function getProject(id: number): ProjectRow | undefined {
  return db.prepare('SELECT * FROM projects WHERE id=?').get(id) as any;
}

export function getProjectBom(projectId: number): BomItem[] {
  const rows = db.prepare('SELECT * FROM project_materials WHERE project_id=?').all(projectId) as any[];
  return rows.map((r) => ({
    material_id: r.material_id,
    ml: r.ml ?? undefined,
    qty: r.qty ?? undefined
  }));
}

export function getAllBoms(): Map<number, BomItem[]> {
  const rows = db.prepare('SELECT * FROM project_materials').all() as any[];
  const map = new Map<number, BomItem[]>();
  for (const r of rows) {
    if (!map.has(r.project_id)) map.set(r.project_id, []);
    map.get(r.project_id)!.push({ material_id: r.material_id, ml: r.ml ?? undefined, qty: r.qty ?? undefined });
  }
  return map;
}

// ---------- Tentativas de login negadas ----------
import fs from 'fs';
import path from 'path';

export interface DeniedAttempt { at: string; email: string; name: string }

export function getDeniedAttempts(limit = 20): DeniedAttempt[] {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  const file = path.join(dataDir, 'tentativas-negadas.csv');
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n').slice(1);
  return lines
    .map((l) => {
      const [at, email, name] = l.split(';');
      return { at: at || '', email: email || '', name: name || '' };
    })
    .reverse()
    .slice(0, limit);
}
