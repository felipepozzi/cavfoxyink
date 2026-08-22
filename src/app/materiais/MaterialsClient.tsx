'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveMaterial, archiveMaterial } from '@/lib/actions';
import { unitCost, brl, parseNum, type Material, type MaterialCategory } from '@/lib/calc';

const CATEGORY_LABEL: Record<MaterialCategory, string> = {
  ml: 'Por ml (tintas, diluente)',
  unidade: 'Por unidade (cartucho, luva, batoque…)',
  kit: 'Kit por sessão (custo fixo)'
};

function displayUnitCost(m: Material): string {
  const uc = unitCost(m);
  if (m.category === 'ml') return `${brl(uc)}/ml`;
  if (m.category === 'unidade') return `${brl(uc)}/un`;
  return `${brl(uc)}/sessão`;
}

export default function MaterialsClient({ materials, welcome }: { materials: Material[]; welcome: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Partial<Material> | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term ? materials.filter((m) => m.name.toLowerCase().includes(term)) : materials;
  }, [q, materials]);

  const groups: MaterialCategory[] = ['ml', 'unidade', 'kit'];

  async function submit() {
    if (!editing?.name?.trim()) return;
    setSaving(true);
    await saveMaterial({
      id: editing.id,
      name: editing.name.trim(),
      category: (editing.category || 'unidade') as MaterialCategory,
      purchase_price: editing.purchase_price || 0,
      purchase_ml: editing.purchase_ml ?? null,
      purchase_units: editing.purchase_units ?? null
    });
    setSaving(false);
    setEditing(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {welcome && (
        <div className="stitch-fox bg-fox-soft p-4 text-sm">
          <p className="font-bold">Lista pronta pra começar 🦊</p>
          <p className="mt-1">
            Deixamos tintas, cartuchos e o kit de biossegurança com preços aproximados de mercado.
            Toque num material pra ajustar pelo que você paga — ou vá direto criar o primeiro projeto.
          </p>
          <button className="btn-primary mt-3 w-full" onClick={() => router.push('/projetos/novo')}>Criar meu primeiro projeto</button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Materiais</h1>
        <button className="btn-fox" onClick={() => setEditing({ category: 'unidade' })}>+ Novo</button>
      </div>

      <input className="input" placeholder="Buscar material…" value={q} onChange={(e) => setQ(e.target.value)} />

      {groups.map((g) => {
        const items = filtered.filter((m) => m.category === g);
        if (!items.length) return null;
        return (
          <section key={g} className="space-y-2">
            <h2 className="label !mb-0">{CATEGORY_LABEL[g]}</h2>
            <div className="grid gap-2">
              {items.map((m) => (
                <button key={m.id} onClick={() => setEditing(m)} className="card p-3.5 text-left flex justify-between items-center gap-3 hover:border-fox/40 transition">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{m.name}</p>
                    <p className="text-xs text-cinza">{displayUnitCost(m)}</p>
                  </div>
                  <span className="text-sm text-cinza shrink-0">{brl(m.purchase_price)}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}

      {editing && (
        <div className="fixed inset-0 z-30 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setEditing(null)}>
          <div className="bg-carvao w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">{editing.id ? 'Editar material' : 'Novo material'}</h2>

            <div>
              <label className="label">Nome</label>
              <input className="input" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Ex.: Tinta preta 30ml" />
            </div>

            <div>
              <label className="label">Como você compra?</label>
              <div className="grid gap-2">
                {groups.map((g) => (
                  <label key={g} className={`stitch p-3 flex items-center gap-2 cursor-pointer ${editing.category === g ? '!border-fox bg-fox-soft' : 'bg-tinta'}`}>
                    <input type="radio" name="cat" checked={editing.category === g} onChange={() => setEditing({ ...editing, category: g })} className="accent-fox" />
                    <span className="text-sm font-semibold">{CATEGORY_LABEL[g]}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="label">{editing.category === 'kit' ? 'Custo do kit por sessão (R$)' : 'Quanto pagou (R$)'}</label>
              <input className="input" inputMode="decimal" value={editing.purchase_price ?? ''} onChange={(e) => setEditing({ ...editing, purchase_price: parseNum(e.target.value) })} />
            </div>

            {editing.category === 'ml' && (
              <div>
                <label className="label">Quantos ml no frasco?</label>
                <input className="input" inputMode="decimal" placeholder="30" value={editing.purchase_ml ?? ''} onChange={(e) => setEditing({ ...editing, purchase_ml: parseNum(e.target.value) })} />
              </div>
            )}

            {editing.category === 'unidade' && (
              <div>
                <label className="label">Quantas unidades vieram?</label>
                <input className="input" inputMode="decimal" placeholder="Ex.: caixa com 20" value={editing.purchase_units ?? ''} onChange={(e) => setEditing({ ...editing, purchase_units: parseNum(e.target.value) })} />
              </div>
            )}

            <div className="flex gap-2 pt-1">
              {editing.id && (
                <button
                  className="btn-ghost !text-red-400 !border-red-900"
                  onClick={async () => { await archiveMaterial(editing.id!); setEditing(null); router.refresh(); }}
                >
                  Excluir
                </button>
              )}
              <button className="btn-ghost flex-1" onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn-primary flex-1" onClick={submit} disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
