import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  Footprints,
  Lock,
  Plus,
  RefreshCw,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  X
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { LEVELS, getLevelProgressStats } from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { WorkoutSession } from '../types';

function formatShortDate(isoDate: string) {
  const [, month, day] = isoDate.split('-');
  return day && month ? `${day}/${month}` : isoDate;
}

export function ProgressView() {
  const profile = useAppStore((s) => s.profile);
  const sessions = useAppStore((s) => s.sessions);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const logBodyWeight = useAppStore((s) => s.logBodyWeight);
  const generateWeeklyReview = useAppStore((s) => s.generateWeeklyReview);
  const deleteWorkoutSession = useAppStore((s) => s.deleteWorkoutSession);

  const [tab, setTab] = useState<'geral' | 'peso' | 'historico'>('geral');
  const [showWeightInput, setShowWeightInput] = useState(false);
  const [selectedSession, setSelectedSession] = useState<WorkoutSession | null>(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [weightDraft, setWeightDraft] = useState(
    () => String(profile?.weightKg ?? 80).replace('.', ',')
  );

  // Exercícios com carga registrados no histórico para o gráfico por exercício
  const loggedExercisesList = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      for (const ex of s.exercises) {
        if (ex.equipment !== 'bodyweight' && ex.sets.length > 0 && !map.has(ex.exerciseId)) {
          map.set(ex.exerciseId, ex.name);
        }
      }
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [sessions]);

  const activeExerciseId =
    selectedExerciseId && loggedExercisesList.some((e) => e.id === selectedExerciseId)
      ? selectedExerciseId
      : (loggedExercisesList[0]?.id ?? '');

  const exerciseProgress = useMemo(() => {
    if (!activeExerciseId) return { points: [], prKg: 0 };
    const points: { date: string; weight: number }[] = [];
    let prKg = 0;
    for (const s of [...sessions].reverse()) {
      const found = s.exercises.find((e) => e.exerciseId === activeExerciseId && e.sets.length > 0);
      if (!found) continue;
      const maxKg = Math.max(...found.sets.map((st) => st.weightKg));
      if (maxKg > prKg) prKg = maxKg;
      points.push({ date: formatShortDate(s.date), weight: maxKg });
    }
    return { points: points.slice(-12), prKg };
  }, [activeExerciseId, sessions]);

  if (!profile) return null;

  const weightHistory = profile.weightHistory ?? [];
  const weightChartData = weightHistory.slice(-16).map((w) => ({
    date: formatShortDate(w.date),
    weight: w.weightKg
  }));
  const weightDelta =
    weightHistory.length >= 2
      ? Number(
          (
            weightHistory[weightHistory.length - 1].weightKg -
            weightHistory[0].weightKg
          ).toFixed(1)
        )
      : null;

  const handleSaveWeight = async () => {
    const parsed = Number(weightDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 30 || parsed > 250) return;
    await logBodyWeight(parsed);
    setShowWeightInput(false);
  };

  const levelStats = getLevelProgressStats(profile);
  const currentLevel = levelStats.level;
  const xpPct = levelStats.overallPct;

  const chartData = [...sessions]
    .slice(0, 12)
    .reverse()
    .map((s) => ({
      date: formatShortDate(s.date),
      volume: s.totalVolumeKg
    }));

  const badges = [
    {
      title: 'Primeiro Passo',
      desc: '1º treino concluído',
      unlocked: sessions.length >= 1
    },
    {
      title: 'Consistência',
      desc: '5 treinos feitos',
      unlocked: sessions.length >= 5
    },
    {
      title: 'Em Chamas',
      desc: '7 dias de sequência',
      unlocked: profile.streakDays >= 7
    },
    {
      title: 'Evolução',
      desc: 'Chegar ao Iniciante II',
      unlocked: currentLevel.index >= 1
    }
  ];

  return (
    <div className="space-y-6 pb-28">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
          RESUMO
        </p>
        <h1 className="mt-0.5 text-[34px] font-bold leading-none tracking-tight text-white">
          Progresso
        </h1>
      </div>

      {/* Abas internas para achar tudo sem scroll infinito */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#1C1C1E] p-1" role="tablist">
        {(
          [
            { id: 'geral', label: 'Visão geral' },
            { id: 'peso', label: 'Peso' },
            { id: 'historico', label: 'Histórico' }
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-10 rounded-xl text-[13px] font-semibold transition active:scale-95 ${
              tab === t.id ? 'bg-[#2C2C2E] text-white shadow' : 'text-[#8E8E93]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'geral' && (
      <>
      {/* 3 Métricas Principais estilo Apple Health */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="ios-card p-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#30D158]/15 text-[#30D158]">
            <Trophy className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-white">{sessions.length}</p>
          <p className="text-[11px] font-medium text-[#8E8E93]">Treinos</p>
        </div>
        <div className="ios-card p-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FF9F0A]/15 text-[#FF9F0A]">
            <Flame className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-white">{profile.streakDays}d</p>
          <p className="text-[11px] font-medium text-[#8E8E93]">Sequência</p>
        </div>
        <div className="ios-card p-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0A84FF]/15 text-[#0A84FF]">
            <TrendingUp className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-white">{profile.xp}</p>
          <p className="text-[11px] font-medium text-[#8E8E93]">XP</p>
        </div>
      </div>

      {/* Nível atual em 2 segundos */}
      <div className="ios-card p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[17px] font-bold text-white">{currentLevel.label}</p>
          <span className="text-xs font-semibold tabular-nums text-[#30D158]">
            {levelStats.requirementText}
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#30D158] transition-all"
            style={{ width: `${xpPct}%` }}
          />
        </div>
        {levelStats.nextLevel && (
          <p className="mt-2 text-[11px] tabular-nums text-[#8E8E93]">
            Meta para {levelStats.nextLevel.label}: {profile.xp}/{levelStats.nextLevel.minXp} XP ·{' '}
            {profile.consistentWeeks}/{levelStats.nextLevel.minConsistentWeeks} semanas consistentes
          </p>
        )}
      </div>

      </>
      )}

      {tab === 'peso' && (
      <>
      {/* Peso Corporal + Tendência */}
      <div className="ios-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A84FF]/15 text-[#0A84FF]">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#8E8E93]">Peso corporal</p>
              <div className="flex items-baseline gap-2">
                <p className="text-[20px] font-bold tabular-nums text-white">
                  {String(profile.weightKg).replace('.', ',')} kg
                </p>
                {weightDelta !== null && weightDelta !== 0 && (
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      (profile.goal === 'fat_loss' ? weightDelta < 0 : weightDelta > 0)
                        ? 'text-[#30D158]'
                        : 'text-[#8E8E93]'
                    }`}
                  >
                    {weightDelta > 0 ? '+' : ''}
                    {String(weightDelta).replace('.', ',')} kg
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setWeightDraft(String(profile.weightKg).replace('.', ','));
              setShowWeightInput((v) => !v);
            }}
            className="flex min-h-9 items-center gap-1 rounded-full bg-[#0A84FF]/15 px-3.5 text-xs font-semibold text-[#0A84FF] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            Registrar
          </button>
        </div>

        {showWeightInput && (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={weightDraft}
              onChange={(e) => setWeightDraft(e.target.value.replace(/[^\d.,]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && void handleSaveWeight()}
              placeholder="Ex: 81,5"
              className="min-h-11 flex-1 rounded-2xl bg-[#2C2C2E] px-4 text-[16px] font-semibold tabular-nums text-white outline-none focus:ring-2 focus:ring-[#0A84FF]"
            />
            <button
              type="button"
              onClick={handleSaveWeight}
              className="min-h-11 rounded-2xl bg-[#0A84FF] px-5 text-sm font-semibold text-white active:scale-95"
            >
              Salvar
            </button>
          </div>
        )}

        {weightChartData.length >= 2 ? (
          <div className="mt-3 h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightChartData}>
                <defs>
                  <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0A84FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#636366" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  domain={['dataMin - 1', 'dataMax + 1']}
                  stroke="#636366"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2C2C2E',
                    border: 'none',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#fff'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="weight"
                  name="Peso (kg)"
                  stroke="#0A84FF"
                  strokeWidth={2.5}
                  fill="url(#weightFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-2.5 text-xs text-[#8E8E93]">
            Registre seu peso 2x para acompanhar a curva de evolução.
          </p>
        )}
      </div>

      </>
      )}

      {tab === 'geral' && (
      <>
      {/* Check-in Semanal IA */}
      <div className="ios-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#30D158]/15 text-[#30D158]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-white">Check-in Semanal IA</p>
              <p className="text-xs text-[#8E8E93]">Cruza treinos, peso e dieta</p>
            </div>
          </div>
          <button
            type="button"
            disabled={aiBusy}
            onClick={generateWeeklyReview}
            className="flex min-h-9 items-center gap-1.5 rounded-full bg-[#30D158]/15 px-3.5 text-xs font-semibold text-[#30D158] active:scale-95 disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${aiBusy ? 'animate-spin' : ''}`} />
            {profile.weeklyAiReview ? 'Atualizar' : 'Analisar'}
          </button>
        </div>

        {profile.weeklyAiReview ? (
          <div className="space-y-2.5 rounded-2xl bg-[#2C2C2E]/60 p-3.5">
            <ul className="space-y-1.5 text-[13px] leading-snug text-white/90">
              {profile.weeklyAiReview.highlights.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
            <p className="rounded-xl bg-[#30D158]/10 px-3 py-2 text-[13px] leading-snug text-[#30D158]">
              <strong>Próximo passo:</strong> {profile.weeklyAiReview.adjustment}
            </p>
          </div>
        ) : (
          <p className="text-xs text-[#8E8E93]">
            Toque em <strong>Analisar</strong> para receber um resumo da sua evolução e 1 ajuste prático.
          </p>
        )}
      </div>

      {/* Gráfico de Volume */}
      <div className="ios-card p-4">
        <p className="text-sm font-semibold text-white">Volume Total por Treino</p>
        <p className="mb-3 text-xs text-[#8E8E93]">Soma de carga × repetições (kg)</p>
        {chartData.length < 2 ? (
          <div className="rounded-2xl bg-[#2C2C2E]/40 py-10 text-center text-xs text-[#8E8E93]">
            Conclua pelo menos 2 treinos para ver o gráfico de evolução.
          </div>
        ) : (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#30D158" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#30D158" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#636366" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#636366" fontSize={11} tickLine={false} axisLine={false} width={38} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2C2C2E',
                    border: 'none',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#fff'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#30D158"
                  strokeWidth={2.5}
                  fill="url(#volFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Evolução de Carga por Exercício */}
      {loggedExercisesList.length > 0 && (
        <div className="ios-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Dumbbell className="h-4 w-4 shrink-0 text-[#FFD60A]" />
              <p className="truncate text-sm font-semibold text-white">Carga por exercício</p>
            </div>
            {exerciseProgress.prKg > 0 && (
              <span className="shrink-0 rounded-full bg-[#FFD60A]/15 px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#FFD60A]">
                PR {exerciseProgress.prKg} kg
              </span>
            )}
          </div>

          <select
            value={activeExerciseId}
            onChange={(e) => setSelectedExerciseId(e.target.value)}
            className="mb-3 min-h-11 w-full rounded-xl bg-[#2C2C2E] px-3 text-[15px] font-medium text-white outline-none"
          >
            {loggedExercisesList.map((ex) => (
              <option key={ex.id} value={ex.id} className="bg-[#1C1C1E] text-white">
                {ex.name}
              </option>
            ))}
          </select>

          {exerciseProgress.points.length < 2 ? (
            <p className="rounded-2xl bg-[#2C2C2E]/40 py-6 text-center text-xs text-[#8E8E93]">
              Registre este exercício em pelo menos 2 treinos para ver a curva de carga.
            </p>
          ) : (
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={exerciseProgress.points}>
                  <defs>
                    <linearGradient id="exWeightFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FFD60A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#FFD60A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#636366" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    domain={['dataMin - 2', 'dataMax + 2']}
                    stroke="#636366"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#2C2C2E',
                      border: 'none',
                      borderRadius: '14px',
                      fontSize: '12px',
                      color: '#fff'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    name="Carga máx. (kg)"
                    stroke="#FFD60A"
                    strokeWidth={2.5}
                    fill="url(#exWeightFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      </>
      )}

      {tab === 'historico' && (
      <>
      {/* Níveis */}
      <div>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Jornada de Níveis
        </h2>
        <div className="ios-card ios-grouped-divider overflow-hidden">
          {LEVELS.map((lvl) => {
            const reached = lvl.index <= currentLevel.index;
            const isCurrent = lvl.id === currentLevel.id;
            return (
              <div
                key={lvl.id}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                  isCurrent ? 'bg-[#30D158]/10' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {reached ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#30D158]" />
                  ) : (
                    <Lock className="h-5 w-5 shrink-0 text-[#636366]" />
                  )}
                  <div>
                    <p className="text-[15px] font-semibold text-white">
                      {lvl.label}
                      {isCurrent && (
                        <span className="ml-2 rounded-full bg-[#30D158] px-2 py-0.5 text-[10px] font-bold text-black">
                          ATUAL
                        </span>
                      )}
                    </p>
                    {isCurrent && (
                      <p className="mt-0.5 text-xs text-[#8E8E93]">{lvl.description}</p>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right text-xs font-medium tabular-nums text-[#8E8E93]">
                  <p>{lvl.minXp} XP</p>
                  {lvl.minConsistentWeeks > 0 && (
                    <p className="text-[10px] text-[#636366]">{lvl.minConsistentWeeks} sem.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conquistas */}
      <div>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Conquistas
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {badges.map((b) => (
            <div
              key={b.title}
              className={`ios-card p-3.5 ${b.unlocked ? '' : 'opacity-45'}`}
            >
              <Award
                className={`h-5 w-5 ${b.unlocked ? 'text-[#FF9F0A]' : 'text-[#636366]'}`}
              />
              <p className="mt-2 text-sm font-semibold text-white">{b.title}</p>
              <p className="text-xs text-[#8E8E93]">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Histórico */}
      {sessions.length > 0 && (
        <div>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
            Últimos Treinos
          </h2>
          <div className="ios-card ios-grouped-divider overflow-hidden">
            {sessions.slice(0, 12).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSession(s)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-white/5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[15px] font-semibold text-white">{s.dayLabel}</p>
                    {s.cardioCompleted && (
                      <span className="rounded-full bg-[#FF9F0A]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#FF9F0A]">
                        Cardio
                      </span>
                    )}
                    {s.prCount && s.prCount > 0 ? (
                      <span className="rounded-full bg-[#FFD60A]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#FFD60A]">
                        PR
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-[#8E8E93]">
                    {formatShortDate(s.date)} · {s.focus}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right tabular-nums">
                    <p className="text-sm font-semibold text-[#30D158]">+{s.xpEarned} XP</p>
                    <p className="text-xs text-[#8E8E93]">{s.totalVolumeKg} kg</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#636366]" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      </>
      )}

      {/* Detalhes do Treino Passado (Bottom Sheet) */}
      {selectedSession &&
        createPortal(
          <div
            className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4"
            onClick={() => setSelectedSession(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="animate-sheet flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[#1C1C1E] sm:rounded-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 px-5 pb-4 pt-3">
                <div className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#30D158]">
                      {formatShortDate(selectedSession.date)} · +{selectedSession.xpEarned} XP
                    </p>
                    <h3 className="mt-0.5 text-[22px] font-bold leading-snug text-white">
                      {selectedSession.dayLabel}
                    </h3>
                    <p className="text-xs text-[#8E8E93]">
                      {selectedSession.focus} · {selectedSession.totalVolumeKg} kg totais
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSession(null)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90"
                    aria-label="Fechar"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                className="min-h-0 flex-1 space-y-3 touch-pan-y overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                {selectedSession.exercises
                  .filter((ex) => ex.sets.length > 0)
                  .map((ex, idx) => (
                    <div
                      key={`${ex.exerciseId}-${idx}`}
                      className="rounded-2xl bg-[#2C2C2E]/70 p-3.5"
                    >
                      <p className="text-[15px] font-semibold text-white">{ex.name}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {ex.sets.map((st) => (
                          <span
                            key={st.setNumber}
                            className="rounded-lg bg-black/40 px-2.5 py-1 text-xs font-medium tabular-nums text-white/90"
                          >
                            {ex.equipment === 'bodyweight'
                              ? `${st.reps} reps`
                              : `${st.weightKg} kg × ${st.reps}`}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                {selectedSession.cardioCompleted && (
                  <div className="flex items-center gap-2.5 rounded-2xl bg-[#FF9F0A]/10 p-3.5 text-sm text-[#FFD60A]">
                    <Footprints className="h-4 w-4 shrink-0 text-[#FF9F0A]" />
                    <span>
                      Cardio: <strong>{selectedSession.cardioCompleted.exercise}</strong> ·{' '}
                      {selectedSession.cardioCompleted.durationMinutes} min
                    </span>
                  </div>
                )}

                {selectedSession.id !== undefined && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        selectedSession.id !== undefined &&
                        window.confirm('Excluir este treino do histórico?')
                      ) {
                        await deleteWorkoutSession(selectedSession.id);
                        setSelectedSession(null);
                      }
                    }}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#FF453A]/15 text-[15px] font-semibold text-[#FF6961] active:scale-[0.98]"
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir treino do histórico
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
