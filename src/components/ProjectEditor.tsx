'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveProject, deleteProject, duplicateProject } from '@/lib/actions';
import {
  price, brl, psychRound, parseNum, unitCost,
  STYLE_MULTS, REGION_MULTS,
  type Material, type BomItem, type Profile
} from '@/lib/calc';
import type { Channel, ProjectRow } from '@/lib/queries';

interface Props {
  project?: ProjectRow;
  initialBom?: BomItem[];
  materials: Material[];
  channels: Channel[];
  profile: Profile;
}

export default function ProjectEditor({ project, initialBom, materials, channels, profile }: Props) {
  const router = useRouter();
  const matMap = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(project?.name || '');
  const [photo, setPhoto] = useState<string | null>(project?.photo || null);
  const [uploading, setUploading] = useState(false);
  const [sessions, setSessions] = useState(String(project?.sessions ?? 1));
  const [prepMin, setPrepMin] = useState(String(project?.prep_min ?? 40));
  const [execMin, setExecMin] = useState(String(project?.exec_min ?? 120));
  const [finishMin, setFinishMin] = useState(String(project?.finish_min ?? 20));
  const [artHours, setArtHours] = useState(String(project?.art_hours ?? 1));
  const [autoral, setAutoral] = useState(project ? !!project.autoral : true);
  const [styleMult, setStyleMult] = useState(project?.style_mult ?? 1.0);
  const [regionMult, setRegionMult] = useState(project?.region_mult ?? 1.0);
  const [margin, setMargin] = useState(String(project?.margin_pct ?? 30));
  const [pkgDiscount, setPkgDiscount] = useState(String(project?.package_discount_pct ?? 10));
  const [channelId, setChannelId] = useState<number | null>(project?.channel_id ?? channels[0]?.id ?? null);
  const [bom, setBom] = useState<BomItem[]>(initialBom || []);
  const [picking, setPicking] = useState(false);
  const [pickQ, setPickQ] = useState('');
  const [saving, setSaving] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const nSessions = Math.max(1, Math.round(parseNum(sessions)) || 1);

  const breakdown = useMemo(
    () =>
      price(
        {
          sessions: nSessions,
          prep_min: parseNum(prepMin),
          exec_min: parseNum(execMin),
          finish_min: parseNum(finishMin),
          art_hours: parseNum(artHours),
          style_mult: styleMult,
          region_mult: regionMult,
          margin_pct: parseNum(margin),
          package_discount_pct: parseNum(pkgDiscount),
          bom
        },
        matMap,
        profile
      ),
    [nSessions, prepMin, execMin, finishMin, artHours, styleMult, regionMult, margin, pkgDiscount, bom, matMap, profile]
  );

  const pickList = useMemo(() => {
    const term = pickQ.trim().toLowerCase();
    const inBom = new Set(bom.map((b) => b.material_id));
    return materials.filter((m) => !inBom.has(m.id) && (!term || m.name.toLowerCase().includes(term)));
  }, [pickQ, materials, bom]);

  function addMaterial(m: Material) {
    const item: BomItem =
      m.category === 'ml' ? { material_id: m.id, ml: 1 } : { material_id: m.id, qty: 1 };
    setBom([...bom, item]);
    setPicking(false);
    setPickQ('');
  }

  function updateItem(idx: number, patch: Partial<BomItem>) {
    setBom(bom.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
  }

  async function uploadPhoto(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json.file) setPhoto(json.file);
      else alert(json.error || 'Falha no upload');
    } catch {
      alert('Falha no upload');
    } finally {
      setUploading(false);
    }
  }

  async function submit() {
    if (!name.trim()) { alert('Dê um nome para o projeto.'); return; }
    setSaving(true);
    await saveProject({
      id: project?.id,
      name: name.trim(),
      photo,
      sessions: nSessions,
      prep_min: parseNum(prepMin),
      exec_min: parseNum(execMin),
      finish_min: parseNum(finishMin),
      art_hours: parseNum(artHours),
      autoral,
      style_mult: styleMult,
      region_mult: regionMult,
      margin_pct: parseNum(margin),
      package_discount_pct: parseNum(pkgDiscount),
      channel_id: channelId,
      notes: project?.notes || '',
      bom
    });
    router.push('/');
    router.refresh();
  }

  const fee = channels.find((c) => c.id === channelId)?.fee_pct ?? 0;
  const perSession = breakdown.pricePerSession(fee);
  const projTotal = breakdown.priceProject(fee);

  return (
    <div className="space-y-5">
      {/* ---------- Nome e foto ---------- */}
      <div className="flex gap-3 items-start">
        <button
          className="h-24 w-24 rounded-2xl stitch bg-carvao flex items-center justify-center overflow-hidden shrink-0"
          onClick={() => fileRef.current?.click()}
          aria-label="Adicionar foto do projeto"
        >
          {uploading ? (
            <span className="text-xs text-cinza">Enviando…</span>
          ) : photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/fotos/${photo}`} alt="Foto do projeto" className="h-full w-full object-cover" />
          ) : (
            <span className="text-center text-xs text-cinza px-2">📷<br />Foto do projeto</span>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPhoto(f); e.target.value = ''; }}
        />
        <div className="flex-1 space-y-2">
          <div>
            <label className="label">Nome do projeto</label>
            <input className="input font-semibold" placeholder="Ex.: Raposa aquarela antebraço" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {photo && (
            <button className="text-xs text-red-400 underline underline-offset-2" onClick={() => setPhoto(null)}>remover foto</button>
          )}
        </div>
      </div>

      {/* ---------- Materiais por sessão ---------- */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">Materiais <span className="text-sm font-normal text-cinza">(por sessão)</span></h2>
          <button className="btn-ghost !py-2 !px-3 text-sm" onClick={() => setPicking(true)}>+ Adicionar</button>
        </div>

        {bom.length === 0 && (
          <button onClick={() => setPicking(true)} className="stitch w-full p-6 text-center text-cinza bg-carvao/50">
            Toque para adicionar tintas, cartuchos e o kit da sessão
          </button>
        )}

        <div className="space-y-3">
          {bom.map((item, idx) => {
            const m = matMap.get(item.material_id);
            if (!m) return null;
            const cost = m.category === 'ml' ? (item.ml || 0) * unitCost(m) : (item.qty ?? 1) * unitCost(m);
            return (
              <div key={idx} className="card p-3.5 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <p className="font-semibold">{m.name}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold">{brl(cost)}</span>
                    <button aria-label="Remover material" className="text-cinza hover:text-red-400 px-1" onClick={() => setBom(bom.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                </div>

                {m.category === 'ml' && (
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-cinza">Usa quantos ml?</label>
                    <input className="input !w-24" inputMode="decimal" value={item.ml || ''} placeholder="0"
                      onChange={(e) => updateItem(idx, { ml: parseNum(e.target.value) })} />
                    <span className="text-xs text-cinza">{brl(unitCost(m))}/ml</span>
                  </div>
                )}

                {m.category !== 'ml' && (
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-cinza">Quantidade</label>
                    <div className="flex items-center gap-1">
                      <button className="btn-ghost !p-2 !rounded-lg" onClick={() => updateItem(idx, { qty: Math.max(0, (item.qty ?? 1) - 1) })}>−</button>
                      <input className="input !w-16 text-center" inputMode="decimal" value={item.qty ?? 1}
                        onChange={(e) => updateItem(idx, { qty: parseNum(e.target.value) })} />
                      <button className="btn-ghost !p-2 !rounded-lg" onClick={() => updateItem(idx, { qty: (item.qty ?? 1) + 1 })}>+</button>
                    </div>
                    <span className="text-xs text-cinza">{brl(unitCost(m))}{m.category === 'kit' ? '/sessão' : '/un'}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Sessões e tempos ---------- */}
      <section className="card p-4 space-y-4">
        <h2 className="font-bold text-lg">Sessões e tempo</h2>
        <div>
          <label className="label">Quantas sessões?</label>
          <div className="flex items-center gap-2">
            <button className="btn-ghost !p-2.5 !rounded-lg" onClick={() => setSessions(String(Math.max(1, nSessions - 1)))}>−</button>
            <input className="input !w-20 text-center font-bold" inputMode="numeric" value={sessions} onChange={(e) => setSessions(e.target.value)} />
            <button className="btn-ghost !p-2.5 !rounded-lg" onClick={() => setSessions(String(nSessions + 1))}>+</button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Preparo (min)</label>
            <input className="input" inputMode="decimal" value={prepMin} onChange={(e) => setPrepMin(e.target.value)} />
          </div>
          <div>
            <label className="label">Execução (min)</label>
            <input className="input" inputMode="decimal" value={execMin} onChange={(e) => setExecMin(e.target.value)} />
          </div>
          <div>
            <label className="label">Finalização (min)</label>
            <input className="input" inputMode="decimal" value={finishMin} onChange={(e) => setFinishMin(e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-cinza -mt-2">Tempos por sessão. Preparo: bancada, biossegurança, stencil · Finalização: curativo, limpeza, descarte</p>
        <div>
          <label className="label">Desenho</label>
          <div className="flex gap-2">
            <button
              className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${autoral ? 'bg-fox text-white border-fox' : 'bg-tinta border-[#3A3A42] text-papel'}`}
              onClick={() => { setAutoral(true); setArtHours('2'); }}>
              Autoral (eu crio)
            </button>
            <button
              className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${!autoral ? 'bg-fox text-white border-fox' : 'bg-tinta border-[#3A3A42] text-papel'}`}
              onClick={() => { setAutoral(false); setArtHours('0.5'); }}>
              Cliente traz
            </button>
          </div>
        </div>
        <div>
          <label className="label">{autoral ? 'Horas de criação da arte (projeto todo)' : 'Horas de adaptação + stencil'}</label>
          <input className="input !w-28" inputMode="decimal" value={artHours} onChange={(e) => setArtHours(e.target.value)} />
          {!autoral && <p className="text-xs text-cinza mt-1">Mesmo com arte do cliente, ajuste e stencil levam tempo — não zere.</p>}
        </div>
      </section>

      {/* ---------- Complexidade ---------- */}
      <section className="card p-4 space-y-4">
        <h2 className="font-bold text-lg">Complexidade</h2>
        <div>
          <label className="label">Estilo</label>
          <div className="flex flex-wrap gap-2">
            {STYLE_MULTS.map((s) => (
              <button key={s.mult}
                className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${styleMult === s.mult ? 'bg-fox text-white border-fox' : 'bg-tinta border-[#3A3A42] text-papel'}`}
                onClick={() => setStyleMult(s.mult)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Região do corpo</label>
          <div className="flex flex-wrap gap-2">
            {REGION_MULTS.map((r) => (
              <button key={r.mult}
                className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${regionMult === r.mult ? 'bg-fox text-white border-fox' : 'bg-tinta border-[#3A3A42] text-papel'}`}
                onClick={() => setRegionMult(r.mult)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Lucro e canal ---------- */}
      <section className="card p-4 space-y-4">
        <h2 className="font-bold text-lg">Lucro e pagamento</h2>
        <div>
          <label className="label">Margem de lucro: {parseNum(margin)}%</label>
          <input type="range" min={0} max={150} step={5} value={parseNum(margin)} onChange={(e) => setMargin(e.target.value)} className="w-full accent-fox" />
        </div>
        {nSessions > 1 && (
          <div>
            <label className="label">Desconto projeto fechado: {parseNum(pkgDiscount)}%</label>
            <input type="range" min={0} max={25} step={1} value={parseNum(pkgDiscount)} onChange={(e) => setPkgDiscount(e.target.value)} className="w-full accent-fox" />
          </div>
        )}
        <div>
          <label className="label">Forma de pagamento</label>
          <div className="flex flex-wrap gap-2">
            {channels.map((c) => (
              <button key={c.id}
                className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${channelId === c.id ? 'bg-papel text-tinta border-papel' : 'bg-tinta border-[#3A3A42] text-papel'}`}
                onClick={() => setChannelId(c.id)}>
                {c.name}{c.fee_pct > 0 ? ` · ${c.fee_pct}%` : ''}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Resultado ---------- */}
      <section className="stitch-fox bg-carvao p-4 space-y-3">
        <div className="flex justify-between items-baseline">
          <span className="text-cinza font-semibold">Custo do projeto</span>
          <span className="font-bold text-lg">{brl(breakdown.projectCost)}</span>
        </div>
        <div className={`grid gap-2 ${nSessions > 1 ? 'grid-cols-2' : ''}`}>
          {nSessions > 1 && (
            <div className="bg-tinta rounded-xl p-3.5 text-center stitch">
              <p className="text-xs font-semibold text-cinza">Por sessão avulsa</p>
              <p className="text-2xl font-extrabold">{brl(psychRound(perSession))}</p>
            </div>
          )}
          <div className="bg-fox-soft rounded-xl p-3.5 text-center">
            <p className="text-xs font-semibold text-cinza">{nSessions > 1 ? `Projeto fechado (${nSessions} sessões)` : 'Preço sugerido'}</p>
            <p className="text-3xl font-extrabold text-fox">{brl(psychRound(projTotal))}</p>
            {nSessions > 1 && parseNum(pkgDiscount) > 0 && (
              <p className="text-xs text-cinza mt-1">já com {parseNum(pkgDiscount)}% de desconto de pacote</p>
            )}
          </div>
        </div>
        <button className="text-sm font-semibold underline underline-offset-4 w-full" onClick={() => setShowBreakdown(!showBreakdown)}>
          {showBreakdown ? 'Esconder detalhes' : 'Ver de onde vem esse preço'}
        </button>
        {showBreakdown && (
          <div className="text-sm space-y-1.5 pt-1">
            <Row k="Materiais por sessão" v={breakdown.materialsPerSession} />
            <Row k="Mão de obra por sessão" v={breakdown.laborPerSession} />
            <Row k="Custos fixos por sessão" v={breakdown.overheadPerSession} />
            <Row k={`Custo de 1 sessão × ${nSessions}`} v={breakdown.sessionCost * nSessions} />
            <Row k={autoral ? "Arte autoral" : "Adaptação/stencil"} v={breakdown.artCost} />
            <Row k={`Provisão de retoque (${profile.retouch_pct}%)`} v={breakdown.retouch} />
            <div className="border-t border-dashed border-[#3A3A42] pt-1.5">
              <Row k="Custo total do projeto" v={breakdown.projectCost} bold />
            </div>
            {fee > 0 && (
              <p className="text-xs text-cinza">
                A taxa de {fee}% do pagamento é cobrada sobre o preço final — o preço sobe pra cobrir a taxa sem comer seu lucro.
              </p>
            )}
          </div>
        )}
      </section>

      {/* ---------- Ações ---------- */}
      <div className="flex gap-2">
        {project?.id && (
          <>
            <button className="btn-ghost" onClick={async () => { const nid = await duplicateProject(project.id); router.push(`/projetos/${nid}`); router.refresh(); }}>Duplicar</button>
            <button className="btn-ghost !text-red-400 !border-red-900" onClick={async () => { if (confirm('Excluir este projeto?')) await deleteProject(project.id); }}>Excluir</button>
          </>
        )}
        <button className="btn-fox flex-1" onClick={submit} disabled={saving || uploading}>{saving ? 'Salvando…' : 'Salvar projeto'}</button>
      </div>

      {/* ---------- Seletor de material ---------- */}
      {picking && (
        <div className="fixed inset-0 z-30 bg-black/60 flex items-end sm:items-center justify-center" onClick={() => setPicking(false)}>
          <div className="bg-carvao w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold">Adicionar material</h2>
            <input autoFocus className="input" placeholder="Buscar…" value={pickQ} onChange={(e) => setPickQ(e.target.value)} />
            <div className="grid gap-2">
              {pickList.map((m) => (
                <button key={m.id} className="stitch bg-tinta p-3 text-left hover:!border-fox transition" onClick={() => addMaterial(m)}>
                  <p className="font-semibold text-sm">{m.name}</p>
                  <p className="text-xs text-cinza">
                    {m.category === 'ml' ? 'por ml' : m.category === 'kit' ? 'kit por sessão' : 'por unidade'}
                  </p>
                </button>
              ))}
              {pickList.length === 0 && (
                <p className="text-sm text-cinza text-center py-4">
                  Nada encontrado. Cadastre em <a className="underline" href="/materiais">Materiais</a>.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ k, v, bold }: { k: string; v: number; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? 'font-bold' : ''}`}>
      <span className="text-cinza">{k}</span>
      <span>{brl(v)}</span>
    </div>
  );
}
