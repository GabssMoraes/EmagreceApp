import { useState } from 'react';
import { Dumbbell, KeyRound, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { EquipmentAccess, FitnessGoal } from '../types';

export function OnboardingView() {
  const saveOnboarding = useAppStore((s) => s.saveOnboarding);
  const loading = useAppStore((s) => s.loading);

  const [name, setName] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('hypertrophy');
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [minutesPerWorkout, setMinutesPerWorkout] = useState(60);
  const [weightKg, setWeightKg] = useState(78);
  const [heightCm, setHeightCm] = useState(175);
  const [age, setAge] = useState(25);
  const [equipment, setEquipment] = useState<EquipmentAccess>('full_gym');
  const [limitations, setLimitations] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveOnboarding(
      {
        name: name.trim() || 'Atleta',
        goal,
        daysPerWeek,
        minutesPerWorkout,
        weightKg,
        heightCm,
        age,
        equipment,
        limitations: limitations.trim()
      },
      geminiApiKey
    );
  };

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-8 pt-safe pb-safe">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Dumbbell className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Bem-vindo ao IronAI</h1>
            <p className="text-sm text-zinc-400">
              Vamos configurar seu plano de musculação do zero ao avançado.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Como você quer ser chamado?
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Gabriel"
                required
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Qual é o seu objetivo principal?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['hypertrophy', 'Hipertrofia (Ganhar massa)'],
                    ['fat_loss', 'Emagrecer & Definir'],
                    ['strength', 'Força Bruta'],
                    ['conditioning', 'Condicionamento']
                  ] as [FitnessGoal, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setGoal(value)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      goal === value
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Dias por semana
                </label>
                <select
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                >
                  {[2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {d} dias / semana
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Tempo por treino
                </label>
                <select
                  value={minutesPerWorkout}
                  onChange={(e) => setMinutesPerWorkout(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                >
                  {[35, 45, 60, 75, 90].map((m) => (
                    <option key={m} value={m}>
                      {m} minutos
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Peso (kg)</label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Altura (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Idade</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Onde você treina?
              </label>
              <select
                value={equipment}
                onChange={(e) => setEquipment(e.target.value as EquipmentAccess)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="full_gym">Academia completa (máquinas, polias, halteres)</option>
                <option value="home_dumbbells">Em casa com halteres / banco</option>
                <option value="bodyweight">Em casa só com peso do corpo</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Alguma lesão ou limitação? (opcional)
              </label>
              <input
                type="text"
                value={limitations}
                onChange={(e) => setLimitations(e.target.value)}
                placeholder="Ex: dor no joelho direito, ombro sensível..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              Chave da API Gemini (opcional agora)
            </div>
            <p className="mb-3 text-xs text-zinc-400">
              Ela fica salva apenas no seu aparelho. Se deixar em branco, o app monta um plano
              inicial offline e você pode colar a chave depois em Ajustes.
            </p>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-4 text-base font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition active:scale-[0.98] disabled:opacity-60"
          >
            <Sparkles className="h-5 w-5" />
            {loading ? 'Montando seu plano...' : 'Começar no Nível Iniciante I'}
          </button>
        </form>
      </div>
    </div>
  );
}
