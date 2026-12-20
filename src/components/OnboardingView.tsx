import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  HeartPulse,
  KeyRound,
  Sparkles,
  Zap
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { EquipmentAccess, FitnessGoal } from '../types';

const GOAL_CARDS: {
  value: FitnessGoal;
  title: string;
  subtitle: string;
  icon: typeof Dumbbell;
  color: string;
}[] = [
  {
    value: 'hypertrophy',
    title: 'Ganhar Massa',
    subtitle: 'Hipertrofia e definição muscular',
    icon: Dumbbell,
    color: 'text-[#30D158]'
  },
  {
    value: 'fat_loss',
    title: 'Emagrecer',
    subtitle: 'Queimar gordura preservando músculos',
    icon: Flame,
    color: 'text-[#FF9F0A]'
  },
  {
    value: 'strength',
    title: 'Ganhar Força',
    subtitle: 'Cargas maiores e menos repetições',
    icon: Zap,
    color: 'text-[#0A84FF]'
  },
  {
    value: 'conditioning',
    title: 'Condicionamento',
    subtitle: 'Mais energia, fôlego e saúde geral',
    icon: HeartPulse,
    color: 'text-[#FF375F]'
  }
];

export function OnboardingView() {
  const saveOnboarding = useAppStore((s) => s.saveOnboarding);
  const loading = useAppStore((s) => s.loading);

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('fat_loss');
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [minutesPerWorkout, setMinutesPerWorkout] = useState(60);
  const [weightInput, setWeightInput] = useState('80');
  const [heightInput, setHeightInput] = useState('175');
  const [ageInput, setAgeInput] = useState('25');
  const [equipment, setEquipment] = useState<EquipmentAccess>('full_gym');
  const [limitations, setLimitations] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');

  const handleFinish = async () => {
    const parsedWeight = Math.min(250, Math.max(35, Number(weightInput.replace(',', '.')) || 80));
    const parsedHeight = Math.min(230, Math.max(120, Number(heightInput) || 175));
    const parsedAge = Math.min(99, Math.max(14, Number(ageInput) || 25));

    await saveOnboarding(
      {
        name: name.trim() || 'Atleta',
        goal,
        daysPerWeek,
        minutesPerWorkout,
        weightKg: parsedWeight,
        heightCm: parsedHeight,
        age: parsedAge,
        equipment,
        limitations: limitations.trim()
      },
      geminiApiKey
    );
  };

  return (
    <div className="px-safe pt-safe pb-safe flex min-h-dvh flex-col bg-black py-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        {/* Barra de progresso superior estilo iOS */}
        <div className="mb-7 flex items-center gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1C1C1E] text-white active:scale-95"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="h-11 w-11" />
          )}
          <div className="flex flex-1 gap-1.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  s <= step ? 'bg-[#30D158]' : 'bg-[#2C2C2E]'
                }`}
              />
            ))}
          </div>
          <span className="w-9 text-right text-xs font-medium text-[#8E8E93]">
            {step}/3
          </span>
        </div>

        {/* Passo 1: Nome e Objetivo */}
        {step === 1 && (
          <div className="animate-in flex-1 space-y-6">
            <div>
              <h1 className="text-[32px] font-bold leading-tight tracking-tight text-white">
                Seu objetivo
              </h1>
              <p className="mt-1.5 text-[15px] text-[#8E8E93]">
                Montamos seu plano em menos de 1 minuto.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
                Seu nome
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Gabriel"
                className="w-full rounded-2xl bg-[#1C1C1E] px-4 py-3.5 text-base text-white placeholder-[#636366] outline-none ring-1 ring-white/5 focus:ring-2 focus:ring-[#30D158]"
              />
            </div>

            <div>
              <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
                Objetivo principal
              </label>
              <div className="space-y-2.5">
                {GOAL_CARDS.map((card) => {
                  const Icon = card.icon;
                  const selected = goal === card.value;
                  return (
                    <button
                      key={card.value}
                      type="button"
                      onClick={() => setGoal(card.value)}
                      className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition active:scale-[0.99] ${
                        selected
                          ? 'bg-[#30D158]/15 ring-2 ring-[#30D158]'
                          : 'bg-[#1C1C1E] ring-1 ring-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-black/50 ${card.color}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-[16px] font-semibold text-white">{card.title}</p>
                          <p className="text-[13px] text-[#8E8E93]">{card.subtitle}</p>
                        </div>
                      </div>
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full ${
                          selected ? 'bg-[#30D158] text-black' : 'border border-white/20'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Passo 2: Rotina e Medidas */}
        {step === 2 && (
          <div className="animate-in flex-1 space-y-5">
            <div>
              <h1 className="text-[32px] font-bold leading-tight tracking-tight text-white">
                Sua rotina
              </h1>
              <p className="mt-1.5 text-[15px] text-[#8E8E93]">
                Ajustamos volume e exercícios pro seu ritmo.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
                Dias por semana
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDaysPerWeek(d)}
                    className={`min-h-12 rounded-2xl text-center text-base font-bold transition active:scale-95 ${
                      daysPerWeek === d
                        ? 'bg-[#30D158] text-black'
                        : 'bg-[#1C1C1E] text-white'
                    }`}
                  >
                    {d}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
                Tempo por treino
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[45, 60, 75, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinutesPerWorkout(m)}
                    className={`min-h-11 rounded-2xl text-center text-sm font-semibold transition active:scale-95 ${
                      minutesPerWorkout === m
                        ? 'bg-white text-black'
                        : 'bg-[#1C1C1E] text-[#EBEBF5]/80'
                    }`}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
                Onde treina
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'full_gym', label: 'Academia' },
                    { value: 'home_dumbbells', label: 'Halteres' },
                    { value: 'bodyweight', label: 'Sem peso' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setEquipment(opt.value)}
                    className={`min-h-11 rounded-2xl text-center text-sm font-semibold transition active:scale-95 ${
                      equipment === opt.value
                        ? 'bg-white text-black'
                        : 'bg-[#1C1C1E] text-[#EBEBF5]/80'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#1C1C1E] p-3">
                <label className="block text-[11px] font-medium text-[#8E8E93]">Peso (kg)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value.replace(/[^\d.,]/g, ''))}
                  className="mt-1 w-full bg-transparent text-xl font-bold tabular-nums text-white outline-none"
                />
              </div>
              <div className="rounded-2xl bg-[#1C1C1E] p-3">
                <label className="block text-[11px] font-medium text-[#8E8E93]">Altura (cm)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value.replace(/\D/g, ''))}
                  className="mt-1 w-full bg-transparent text-xl font-bold tabular-nums text-white outline-none"
                />
              </div>
              <div className="rounded-2xl bg-[#1C1C1E] p-3">
                <label className="block text-[11px] font-medium text-[#8E8E93]">Idade</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={ageInput}
                  onChange={(e) => setAgeInput(e.target.value.replace(/\D/g, ''))}
                  className="mt-1 w-full bg-transparent text-xl font-bold tabular-nums text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
                Dor ou lesão (opcional)
              </label>
              <input
                type="text"
                value={limitations}
                onChange={(e) => setLimitations(e.target.value)}
                placeholder="Ex: joelho sensível, ombro…"
                className="w-full rounded-2xl bg-[#1C1C1E] px-4 py-3.5 text-[16px] text-white placeholder-[#636366] outline-none ring-1 ring-white/5 focus:ring-2 focus:ring-[#30D158]"
              />
            </div>
          </div>
        )}

        {/* Passo 3: Chave Gemini */}
        {step === 3 && (
          <div className="animate-in flex-1 space-y-6">
            <div>
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#30D158]/15 text-[#30D158]">
                <KeyRound className="h-7 w-7" />
              </div>
              <h1 className="text-[32px] font-bold leading-tight tracking-tight text-white">
                IA Gemini (opcional)
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[#8E8E93]">
                Fica salva só no seu iPhone. Você pode pular agora e adicionar depois em Ajustes.
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="Cole sua chave AIza... (opcional)"
                className="w-full rounded-2xl bg-[#1C1C1E] px-4 py-4 text-base text-white placeholder-[#636366] outline-none ring-1 ring-white/5 focus:ring-2 focus:ring-[#30D158]"
              />
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sm font-medium text-[#0A84FF]"
              >
                Não tem chave ainda? Pegar grátis no Google AI Studio →
              </a>
            </div>
          </div>
        )}

        {/* Botão de Ação Inferior */}
        <div className="pt-6">
          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#30D158] py-4 text-[17px] font-semibold text-black transition active:scale-[0.98]"
            >
              Continuar
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleFinish}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#30D158] py-4 text-[17px] font-semibold text-black transition active:scale-[0.98] disabled:opacity-50"
            >
              <Sparkles className="h-5 w-5" />
              {loading
                ? 'Criando seu plano…'
                : geminiApiKey.trim()
                  ? 'Criar plano com IA'
                  : 'Começar sem IA'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
