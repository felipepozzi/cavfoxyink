'use server';

import db from './db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import fs from 'fs';
import path from 'path';
import type { BomItem } from './calc';

// ---------- Profile ----------
export async function saveProfile(data: {
  monthly_fixed_costs: number;
  desired_salary: number;
  monthly_hours: number;
  experience_mult: number;
  retouch_pct: number;
}) {
  db.prepare(
    'UPDATE profile SET monthly_fixed_costs=?, desired_salary=?, monthly_hours=?, experience_mult=?, retouch_pct=?, onboarded=1 WHERE id=1'
  ).run(data.monthly_fixed_costs, data.desired_salary, data.monthly_hours, data.experience_mult, data.retouch_pct);
  revalidatePath('/', 'layout');
}

// ---------- Materials ----------
export async function saveMaterial(data: {
  id?: number;
  name: string;
  category: 'ml' | 'unidade' | 'kit';
  purchase_price: number;
  purchase_ml: number | null;
  purchase_units: number | null;
}) {
  if (data.id) {
    db.prepare(
      'UPDATE materials SET name=?, category=?, purchase_price=?, purchase_ml=?, purchase_units=? WHERE id=?'
    ).run(data.name, data.category, data.purchase_price, data.purchase_ml, data.purchase_units, data.id);
  } else {
    db.prepare(
      'INSERT INTO materials (name, category, purchase_price, purchase_ml, purchase_units) VALUES (?,?,?,?,?)'
    ).run(data.name, data.category, data.purchase_price, data.purchase_ml, data.purchase_units);
  }
  revalidatePath('/materiais');
  revalidatePath('/projetos', 'layout');
}

export async function archiveMaterial(id: number) {
  const used = db.prepare('SELECT COUNT(*) as c FROM project_materials WHERE material_id=?').get(id) as { c: number };
  if (used.c > 0) {
    db.prepare('UPDATE materials SET archived=1 WHERE id=?').run(id);
  } else {
    db.prepare('DELETE FROM materials WHERE id=?').run(id);
  }
  revalidatePath('/materiais');
}

// ---------- Channels ----------
export async function saveChannel(data: { id?: number; name: string; fee_pct: number }) {
  if (data.id) db.prepare('UPDATE channels SET name=?, fee_pct=? WHERE id=?').run(data.name, data.fee_pct, data.id);
  else db.prepare('INSERT INTO channels (name, fee_pct) VALUES (?,?)').run(data.name, data.fee_pct);
  revalidatePath('/config');
  revalidatePath('/projetos', 'layout');
}

export async function deleteChannel(id: number) {
  db.prepare('UPDATE projects SET channel_id=NULL WHERE channel_id=?').run(id);
  db.prepare('DELETE FROM channels WHERE id=?').run(id);
  revalidatePath('/config');
}

// ---------- Projects ----------
export interface ProjectSave {
  id?: number;
  name: string;
  photo: string | null;
  sessions: number;
  prep_min: number;
  exec_min: number;
  finish_min: number;
  art_hours: number;
  autoral: boolean;
  style_mult: number;
  region_mult: number;
  margin_pct: number;
  package_discount_pct: number;
  channel_id: number | null;
  notes: string;
  bom: BomItem[];
}

export async function saveProject(data: ProjectSave): Promise<number> {
  let projectId = data.id;
  const tx = db.transaction(() => {
    if (projectId) {
      db.prepare(
        `UPDATE projects SET name=?, photo=?, sessions=?, prep_min=?, exec_min=?, finish_min=?,
         art_hours=?, autoral=?, style_mult=?, region_mult=?, margin_pct=?, package_discount_pct=?, channel_id=?, notes=? WHERE id=?`
      ).run(data.name, data.photo, data.sessions, data.prep_min, data.exec_min, data.finish_min,
        data.art_hours, data.autoral ? 1 : 0, data.style_mult, data.region_mult, data.margin_pct, data.package_discount_pct,
        data.channel_id, data.notes, projectId);
      db.prepare('DELETE FROM project_materials WHERE project_id=?').run(projectId);
    } else {
      const r = db.prepare(
        `INSERT INTO projects (name, photo, sessions, prep_min, exec_min, finish_min, art_hours, autoral,
         style_mult, region_mult, margin_pct, package_discount_pct, channel_id, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).run(data.name, data.photo, data.sessions, data.prep_min, data.exec_min, data.finish_min,
        data.art_hours, data.autoral ? 1 : 0, data.style_mult, data.region_mult, data.margin_pct, data.package_discount_pct,
        data.channel_id, data.notes);
      projectId = Number(r.lastInsertRowid);
    }
    const ins = db.prepare('INSERT INTO project_materials (project_id, material_id, ml, qty) VALUES (?,?,?,?)');
    for (const item of data.bom) ins.run(projectId, item.material_id, item.ml ?? null, item.qty ?? null);
  });
  tx();
  revalidatePath('/');
  return projectId!;
}

export async function deleteProject(id: number) {
  const p = db.prepare('SELECT photo FROM projects WHERE id=?').get(id) as { photo: string | null } | undefined;
  db.prepare('DELETE FROM project_materials WHERE project_id=?').run(id);
  db.prepare('DELETE FROM projects WHERE id=?').run(id);
  if (p?.photo) {
    const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
    const f = path.join(dataDir, 'uploads', p.photo);
    try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {}
  }
  revalidatePath('/');
  redirect('/');
}

export async function duplicateProject(id: number): Promise<number> {
  let newId = 0;
  const tx = db.transaction(() => {
    const p = db.prepare('SELECT * FROM projects WHERE id=?').get(id) as any;
    const r = db.prepare(
      `INSERT INTO projects (name, photo, sessions, prep_min, exec_min, finish_min, art_hours, autoral,
       style_mult, region_mult, margin_pct, package_discount_pct, channel_id, notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(p.name + ' (cópia)', p.photo, p.sessions, p.prep_min, p.exec_min, p.finish_min, p.art_hours, p.autoral,
      p.style_mult, p.region_mult, p.margin_pct, p.package_discount_pct, p.channel_id, p.notes);
    newId = Number(r.lastInsertRowid);
    const items = db.prepare('SELECT * FROM project_materials WHERE project_id=?').all(id) as any[];
    const ins = db.prepare('INSERT INTO project_materials (project_id, material_id, ml, qty) VALUES (?,?,?,?)');
    for (const it of items) ins.run(newId, it.material_id, it.ml, it.qty);
  });
  tx();
  revalidatePath('/');
  return newId;
}
