'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveProfile, saveChannel, deleteChannel } from '@/lib/actions';
import { signOut } from 'next-auth/react';
import { brl, parseNum, EXPERIENCE_LEVELS, type Profile } from '@/lib/calc';
import type { Channel, DeniedAttempt } from '@/lib/queries';

export default function ConfigClient({ profile, channels, denied }: { profile: Profile; channels: Channel[]; denied: DeniedAttempt[] }) {
  const router = useRouter();
  const [fixed, setFixed] = useState(String(profile.monthly_fixed_costs));
  const [salary, setSalary] = useState(String(profile.desired_salary));
  const [hours, setHours] = useState(String(profile.monthly_hours));
  const [expMult, setExpMult] = useState(profile.experience_mult ?? 1.0);
  const [retouch, setRetouch] = useState(String(profile.retouch_pct ?? 5));
  const [savingP, setSavingP] = useState(false);
  const [newCh, setNewCh] = useState({ name: '', fee: '' });

  const h = parseNum(hours) || 1;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Ajustes</h1>

      <section className="card p-4 space-y-4">
        <h2 className="font-bold text-lg">Seu financeiro</h2>
        <div>
          <label className="label">Custos fixos por mês (R$)</label>
          <input className="input" inputMode="decimal" value={fixed} onChange={(e) => setFixed(e.target.value)} />
          <p className="text-xs text-cinza mt-1">aluguel/cadeira, Descarpack, biossegurança, alvará, MEI…</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Salário desejado (R$)</label>
            <input className="input" inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} />
          </div>
          <div>
            <label className="label">Horas por mês</label>
            <input className="input" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Nível de experiência</label>
          <div className="grid gap-2">
            {EXPERIENCE_LEVELS.map((l) => (
              <label key={l.mult} className={`stitch p-3 flex items-center justify-between cursor-pointer ${expMult === l.mult ? '!border-fox bg-fox-soft' : 'bg-tinta'}`}>
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <input type="radio" name="exp" checked={expMult === l.mult} onChange={() => setExpMult(l.mult)} className="accent-fox" />
                  {l.label}
                </span>
                <span className="text-xs text-cinza">hora × {l.mult.toFixed(1).replace('.', ',')}</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Provisão de retoque: {parseNum(retouch)}%</label>
          <input type="range" min={0} max={15} step={1} value={parseNum(retouch)} onChange={(e) => setRetouch(e.target.value)} className="w-full accent-fox" />
        </div>
        <div className="stitch p-3 bg-tinta text-sm flex justify-between">
          <span>Sua hora vale</span>
          <strong>{brl((parseNum(salary) / h) * expMult)} + {brl(parseNum(fixed) / h)} de custo fixo</strong>
        </div>
        <button
          className="btn-primary w-full"
          disabled={savingP}
          onClick={async () => {
            setSavingP(true);
            await saveProfile({ monthly_fixed_costs: parseNum(fixed), desired_salary: parseNum(salary), monthly_hours: h, experience_mult: expMult, retouch_pct: parseNum(retouch) });
            setSavingP(false);
            router.refresh();
          }}
        >
          {savingP ? 'Salvando…' : 'Salvar financeiro'}
        </button>
        <p className="text-xs text-cinza">Ao salvar, os preços de todos os projetos são recalculados automaticamente.</p>
      </section>

      <section className="card p-4 space-y-3">
        <h2 className="font-bold text-lg">Formas de pagamento</h2>
        {channels.map((c) => (
          <ChannelRow key={c.id} channel={c} onChanged={() => router.refresh()} />
        ))}
        <div className="stitch p-3 space-y-2 bg-white">
          <p className="text-sm font-semibold text-cinza">Novo canal</p>
          <div className="flex gap-2">
            <input className="input flex-1" placeholder="Ex.: Crédito 10x" value={newCh.name} onChange={(e) => setNewCh({ ...newCh, name: e.target.value })} />
            <input className="input !w-24" inputMode="decimal" placeholder="taxa %" value={newCh.fee} onChange={(e) => setNewCh({ ...newCh, fee: e.target.value })} />
            <button
              className="btn-ghost"
              onClick={async () => {
                if (!newCh.name.trim()) return;
                await saveChannel({ name: newCh.name.trim(), fee_pct: parseNum(newCh.fee) });
                setNewCh({ name: '', fee: '' });
                router.refresh();
              }}
            >
              +
            </button>
          </div>
        </div>
      </section>

      <section className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">Tentativas de acesso negadas</h2>
          <a href="/api/tentativas" className="text-sm font-semibold text-marinho underline underline-offset-4">Baixar CSV</a>
        </div>
        {denied.length === 0 ? (
          <p className="text-sm text-cinza">Nenhuma tentativa registrada.</p>
        ) : (
          <div className="space-y-1.5">
            {denied.map((d, i) => (
              <div key={i} className="flex justify-between gap-2 text-sm border-b border-dashed border-[#2E2E36] pb-1.5 last:border-0">
                <span className="font-semibold truncate">{d.email}</span>
                <span className="text-cinza shrink-0">{d.at}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        className="btn-ghost w-full !text-red-400 !border-red-900"
        onClick={() => signOut({ callbackUrl: '/entrar' })}
      >
        Sair da conta
      </button>
    </div>
  );
}

function ChannelRow({ channel, onChanged }: { channel: Channel; onChanged: () => void }) {
  const [fee, setFee] = useState(String(channel.fee_pct));
  return (
    <div className="flex items-center gap-2">
      <span className="flex-1 font-semibold text-sm truncate">{channel.name}</span>
      <input
        className="input !w-20 !py-2 text-center"
        inputMode="decimal"
        value={fee}
        onChange={(e) => setFee(e.target.value)}
        onBlur={async () => {
          if (parseNum(fee) !== channel.fee_pct) {
            await saveChannel({ id: channel.id, name: channel.name, fee_pct: parseNum(fee) });
            onChanged();
          }
        }}
      />
      <span className="text-xs text-cinza">%</span>
      <button
        aria-label={`Excluir canal ${channel.name}`}
        className="text-cinza hover:text-red-400 px-1"
        onClick={async () => {
          if (confirm(`Excluir o canal "${channel.name}"?`)) {
            await deleteChannel(channel.id);
            onChanged();
          }
        }}
      >
        ✕
      </button>
    </div>
  );
}
