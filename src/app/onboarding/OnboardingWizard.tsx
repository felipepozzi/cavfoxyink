'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveProfile } from '@/lib/actions';
import { brl, parseNum, EXPERIENCE_LEVELS } from '@/lib/calc';

interface CostLine { label: string; value: string; hint?: string }

export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [costs, setCosts] = useState<CostLine[]>([
    { label: 'Aluguel / cadeira no estúdio', value: '600' },
    { label: 'Luz e internet (parte do estúdio)', value: '100' },
    { label: 'Descarte de perfurocortantes (Descarpack)', value: '60' },
    { label: 'Biossegurança recorrente (autoclave, insumos)', value: '80', hint: 'manutenção, testes, esterilização' },
    { label: 'Alvará / vigilância sanitária (diluído)', value: '40' },
    { label: 'Outros custos do mês', value: '0', hint: 'MEI (DAS), marketing, equipamento' }
  ]);
  const [salary, setSalary] = useState('3000');
  const [hours, setHours] = useState('100');
  const [expMult, setExpMult] = useState(1.0);
  const [retouch, setRetouch] = useState('5');

  const totalCosts = useMemo(() => costs.reduce((s, c) => s + parseNum(c.value), 0), [costs]);
  const hourly = useMemo(() => {
    const h = parseNum(hours) || 1;
    return { labor: (parseNum(salary) / h) * expMult, overhead: totalCosts / h };
  }, [salary, hours, totalCosts, expMult]);

  async function finish() {
    setSaving(true);
    await saveProfile({
      monthly_fixed_costs: totalCosts,
      desired_salary: parseNum(salary),
      monthly_hours: parseNum(hours) || 1,
      experience_mult: expMult,
      retouch_pct: parseNum(retouch)
    });
    router.push('/materiais?bemvinda=1');
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div className="flex gap-1.5" aria-label={`Passo ${step + 1} de 3`}>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-fox' : 'bg-[#2E2E36]'}`} />
        ))}
      </div>

      {step === 0 && (
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold">Custos fixos do mês</h1>
            <p className="text-cinza mt-1">
              O que você gasta pra manter o estúdio rodando, mesmo sem tatuar ninguém. Valores sugeridos — ajuste do seu jeito.
            </p>
          </div>
          <div className="card p-4 space-y-3">
            {costs.map((c, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{c.label}</p>
                  {c.hint && <p className="text-xs text-cinza">{c.hint}</p>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-cinza text-sm">R$</span>
                  <input
                    className="input !w-24 text-right"
                    inputMode="decimal"
                    value={c.value}
                    onChange={(e) => setCosts(costs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                  />
                </div>
              </div>
            ))}
            <div className="stitch p-3 flex justify-between items-center bg-tinta">
              <span className="font-semibold">Total por mês</span>
              <span className="font-extrabold text-lg">{brl(totalCosts)}</span>
            </div>
          </div>
          <button className="btn-primary w-full" onClick={() => setStep(1)}>Continuar</button>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold">Quanto você quer ganhar?</h1>
            <p className="text-cinza mt-1">Salário desejado, horas de trabalho e seu nível de experiência.</p>
          </div>
          <div className="card p-4 space-y-4">
            <div>
              <label className="label">Salário desejado por mês</label>
              <div className="flex items-center gap-2">
                <span className="text-cinza">R$</span>
                <input className="input" inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Horas de trabalho por mês</label>
              <input className="input" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} />
              <p className="text-xs text-cinza mt-1.5">Inclui atendimento, arte e preparo. Ex.: 5h/dia, 5 dias/semana ≈ 100h</p>
            </div>
            <div>
              <label className="label">Nível de experiência</label>
              <div className="grid gap-2">
                {EXPERIENCE_LEVELS.map((l) => (
                  <label key={l.mult} className={`stitch p-3 flex items-center justify-between cursor-pointer ${expMult === l.mult ? '!border-fox bg-fox-soft' : 'bg-carvao'}`}>
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <input type="radio" name="exp" checked={expMult === l.mult} onChange={() => setExpMult(l.mult)} className="accent-fox" />
                      {l.label}
                    </span>
                    <span className="text-xs text-cinza">hora × {l.mult.toFixed(1).replace('.', ',')}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="stitch-fox p-3 bg-fox-soft">
              <p className="text-sm font-semibold">Sua hora vale</p>
              <p className="text-2xl font-extrabold text-fox">{brl(hourly.labor)}</p>
              <p className="text-xs text-cinza mt-1">+ {brl(hourly.overhead)}/hora de custos fixos embutidos em cada sessão</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setStep(0)}>Voltar</button>
            <button className="btn-primary flex-1" onClick={() => setStep(2)}>Continuar</button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold">Retoque e resumo</h1>
          </div>
          <div className="card p-4 space-y-4">
            <div>
              <label className="label">Provisão de retoque: {parseNum(retouch)}%</label>
              <input type="range" min={0} max={15} step={1} value={parseNum(retouch)} onChange={(e) => setRetouch(e.target.value)} className="w-full accent-fox" />
              <p className="text-xs text-cinza mt-1.5">
                Retoque gratuito faz parte do serviço — esse % embute o custo dele em cada orçamento. 5% é um bom padrão.
              </p>
            </div>
            <div className="text-sm space-y-2 border-t border-dashed border-[#3A3A42] pt-3">
              <p><strong>1. Materiais</strong> — tintas, cartuchos e kit de biossegurança já vêm com preços aproximados; ajuste pelos seus.</p>
              <p><strong>2. Projetos</strong> — cadastre a tattoo com foto, sessões, tempos e materiais por sessão.</p>
              <p><strong>3. Preço na hora</strong> — por sessão e projeto fechado, no Pix ou parcelado.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setStep(1)}>Voltar</button>
            <button className="btn-fox flex-1" onClick={finish} disabled={saving}>
              {saving ? 'Salvando…' : 'Começar'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
