import { useState } from 'react';
import {
  AlertTriangle,
  BellPlus,
  CalendarClock,
  Check,
  Clock,
  Flame,
  Footprints,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import {
  buildCardioPlanForDay,
  getLevelProgressStats,
  getPlanCycleStatus,
  getWeeklyProgress
} from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { PlannedExercise } from '../types';
import { downloadWorkoutReminderIcs } from '../utils/calendarReminder';
import { ExerciseVideoModal } from './ExerciseVideoModal';

function formatTodayLabel() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  })
    .format(new Date())
    .toUpperCase();
}

export function TodayView() {
  const profile = useAppStore((s) => s.profile);
  const currentPlan = useAppStore((s) => s.currentPlan);
  const sessions = useAppStore((s) => s.sessions);
  const inactivity = useAppStore((s) => s.inactivity);
  const settings = useAppStore((s) => s.settings);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const startWorkout = useAppStore((s) => s.startWorkout);
  const refreshDailyMotivation = useAppStore((s) => s.refreshDailyMotivation);
  const regenerateWeeklyPlan = useAppStore((s) => s.regenerateWeeklyPlan);

  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    if (!currentPlan || currentPlan.days.length === 0) return 0;
    return sessions.length % currentPlan.days.length;
  });
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);

  if (!profile || !currentPlan) return null;

  const levelStats = getLevelProgressStats(profile);
  const { level, overallPct: xpProgress } = levelStats;

  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - xpProgress / 100);

  const safeIndex = Math.min(selectedDayIndex, currentPlan.days.length - 1);
  const todayWorkout = currentPlan.days[safeIndex];
  const weekly = getWeeklyProgress(sessions, profile.daysPerWeek);
  const cycle = getPlanCycleStatus(currentPlan, sessions, profile.daysPerWeek);
  const todayCardio = todayWorkout
    ? todayWorkout.cardio ?? buildCardioPlanForDay(profile, todayWorkout.focus, safeIndex)
    : null;

  const motivationText =
    settings?.lastMotivationMessage ||
    currentPlan.aiMotivation ||
    'Bora treinar! Cada série limpa te aproxima do seu objetivo.';

  const isWarning =
    inactivity &&
    (inactivity.status === 'warning' ||
      inactivity.status === 'regressed_1' ||
      inactivity.status === 'regressed_2');
  // Readaptação e alerta de pausa contam a mesma história: mostra só um aviso
  const showReadaptation = profile.readaptationWorkoutsRemaining > 0 && !isWarning;

  return (
    <div className="space-y-6 pb-28">
      {/* Cabeçalho estilo Apple Fitness */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#8E8E93]">
            {formatTodayLabel()}
          </p>
          <h1 className="mt-0.5 text-[34px] font-bold leading-none tracking-tight text-white">
            Hoje
          </h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-[#1C1C1E] px-3.5 py-1.5 text-sm font-semibold text-[#FF9F0A]">
          <Flame className="h-4 w-4 fill-current" />
          {profile.streakDays} {profile.streakDays === 1 ? 'dia' : 'dias'}
        </div>
      </div>

      {/* Resumo compacto: nível + meta semanal */}
      <div className="ios-card p-4">
        <div className="flex items-center gap-3.5">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg className="h-14 w-14 -rotate-90 drop-shadow-[0_0_6px_rgba(48,209,88,0.35)]" viewBox="0 0 76 76">
            <defs>
              <linearGradient id="levelRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#32D74B" />
                <stop offset="100%" stopColor="#00C7BE" />
              </linearGradient>
            </defs>
            <circle
              cx="38"
              cy="38"
              r={ringRadius}
              fill="none"
              stroke="rgba(48,209,88,0.16)"
              strokeWidth="7"
            />
            <circle
              cx="38"
              cy="38"
              r={ringRadius}
              fill="none"
              stroke="url(#levelRingGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>
          <span className="absolute text-[11px] font-bold tabular-nums text-white">{xpProgress}%</span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold tracking-tight text-white">{level.label}</p>
          <p className="truncate text-xs tabular-nums text-[#30D158]">
            {profile.xp} XP · {levelStats.requirementText}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[17px] font-bold tabular-nums text-white">
            {weekly.completedCount}/{weekly.target}
          </p>
          <p className="text-[11px] text-[#8E8E93]">na semana</p>
        </div>
        </div>

        <div className="mt-3.5 grid grid-cols-7 gap-1.5 border-t border-white/[0.08] pt-3.5">
          {weekly.days.map((d, i) => (
            <div
              key={d.isoDate}
              aria-label={`${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][i]}${d.done ? ' — treinou' : ''}`}
              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold ${
                d.done
                  ? 'bg-[#30D158] text-black'
                  : d.isToday
                    ? 'bg-[#2C2C2E] text-white ring-2 ring-[#30D158]'
                    : 'bg-[#2C2C2E]/60 text-[#8E8E93]'
              }`}
            >
              {d.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : d.label}
            </div>
          ))}
        </div>
      </div>

      {cycle.shouldRotate && (
        <div className="ios-card space-y-3 border border-[#0A84FF]/30 bg-[#0A84FF]/10 p-4">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-[#0A84FF]" />
            <div>
              <p className="text-[15px] font-bold text-white">Hora de trocar de treino!</p>
              <p className="mt-0.5 text-[13px] leading-snug text-white/80">
                Você completou {cycle.workoutsDone} treinos com esta ficha. Gere um novo ciclo para
                variar os estímulos e evitar platô.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => regenerateWeeklyPlan(Boolean(settings?.geminiApiKey))}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0A84FF] text-[15px] font-semibold text-white active:scale-[0.98] disabled:opacity-40"
          >
            <Sparkles className={`h-4 w-4 ${aiBusy ? 'animate-spin' : ''}`} />
            {aiBusy
              ? 'Criando novo ciclo…'
              : settings?.geminiApiKey
                ? 'Gerar novo treino com IA'
                : 'Gerar novo treino'}
          </button>
        </div>
      )}

      {showReadaptation && (
        <div className="flex items-start gap-3 rounded-2xl bg-[#FF9F0A]/15 p-4 text-[13px] text-[#FFD60A]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#FF9F0A]" />
          <p className="leading-snug">
            <strong>Readaptação:</strong> {profile.readaptationWorkoutsRemaining}{' '}
            {profile.readaptationWorkoutsRemaining === 1 ? 'treino' : 'treinos'} com carga ~10% menor.
          </p>
        </div>
      )}

      {isWarning && inactivity && (
        <div className="flex items-start gap-3 rounded-2xl bg-[#FF453A]/15 p-4 text-[13px] text-[#FF6961]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF453A]" />
          <div>
            <p className="font-semibold text-white">
              {inactivity.status === 'warning'
                ? 'Atenção: risco de perdas'
                : 'Nível reduzido por pausa'}
            </p>
            <p className="mt-1 leading-snug">{inactivity.message}</p>
          </div>
        </div>
      )}

      {/* Seção do Treino */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="shrink-0 text-[22px] font-bold tracking-tight text-white">Treino de hoje</h2>
          <span className="truncate pl-3 text-[13px] text-[#8E8E93]">{currentPlan.splitName}</span>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-[#1C1C1E] p-1">
          {currentPlan.days.map((day, idx) => {
            const active = safeIndex === idx;
            return (
              <button
                key={day.id}
                onClick={() => setSelectedDayIndex(idx)}
                className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-semibold transition active:scale-95 ${
                  active ? 'bg-[#2C2C2E] text-white shadow' : 'text-[#8E8E93]'
                }`}
              >
                {day.dayLabel}
              </button>
            );
          })}
        </div>

        {/* Lista limpa de exercícios do treino */}
        {todayWorkout && (
          <div className="ios-hero-card overflow-hidden">
            <div className="space-y-3.5 border-b border-white/[0.08] p-4">
              <div>
                <p className="text-[17px] font-bold text-white">{todayWorkout.focus}</p>
                <p className="mt-0.5 text-[13px] tabular-nums text-[#8E8E93]">
                  {todayWorkout.exercises.length} exercícios · ~{profile.minutesPerWorkout} min
                  {todayCardio ? ` · +${todayCardio.durationMinutes} min cardio` : ''}
                </p>
              </div>
              <button
                onClick={() => startWorkout(todayWorkout)}
                disabled={todayWorkout.exercises.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#30D158] py-4 text-[17px] font-semibold text-black transition active:scale-[0.98] disabled:opacity-40"
              >
                <Play className="h-5 w-5 fill-current" />
                Iniciar {todayWorkout.dayLabel}
              </button>
            </div>
            <p className="px-4 pt-3 text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Toque para ver como fazer
            </p>

            <div className="ios-grouped-divider">
              {todayWorkout.exercises.map((ex, i) => (
                <button
                  key={`${ex.exerciseId}-${i}`}
                  type="button"
                  onClick={() => setVideoExercise(ex)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-white/5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2C2C2E] text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-white">{ex.name}</p>
                      <p className="text-[13px] tabular-nums text-[#8E8E93]">
                        {ex.sets} × {ex.repMin}–{ex.repMax} · {ex.restSeconds}s
                      </p>
                    </div>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A84FF]/15 text-[#0A84FF]">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                </button>
              ))}
            </div>

            {todayCardio && (
              <div className="border-t border-white/10 bg-[#2C2C2E]/35 px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF9F0A]/15 text-[#FF9F0A]">
                      <Footprints className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-white">
                        {todayCardio.exercise} · {todayCardio.durationMinutes} min
                      </p>
                      <p className="text-xs text-[#FF9F0A]">
                        {todayCardio.when} · {todayCardio.intensity}
                      </p>
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#8E8E93]">{todayCardio.howTo}</p>
              </div>
            )}

          </div>
        )}
      </div>

      {/* Agenda + Coach IA agrupados */}
      <div>
        <p className="section-label">Agenda & Coach IA</p>
        <div className="ios-card ios-grouped-divider overflow-hidden">
          {profile.nextWorkoutGuidance && !isWarning && (
            <div className="grid grid-cols-2 divide-x divide-white/[0.08]">
              <div className="px-4 py-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#30D158]">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Próximo ideal
                </p>
                <p className="mt-1 text-[13px] font-semibold leading-snug text-white">
                  {profile.nextWorkoutGuidance.recommendedLabel}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#FF9F0A]">
                  <Clock className="h-3.5 w-3.5" />
                  Prazo limite
                </p>
                <p className="mt-1 text-[13px] font-semibold leading-snug text-[#FFD60A]">
                  {profile.nextWorkoutGuidance.deadlineLabel}
                </p>
              </div>
            </div>
          )}
          {profile.nextWorkoutGuidance && !isWarning && (
            <button
              type="button"
              onClick={() =>
                profile.nextWorkoutGuidance &&
                downloadWorkoutReminderIcs(profile.nextWorkoutGuidance, profile.minutesPerWorkout)
              }
              className="flex min-h-12 w-full items-center gap-2.5 px-4 text-left text-[15px] font-medium text-[#0A84FF] active:bg-white/5"
            >
              <BellPlus className="h-4 w-4" />
              Lembrar no Calendário do iPhone
            </button>
          )}
          <div className="px-4 py-3">
            <div className="flex min-h-8 items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#30D158]">
                <Sparkles className="h-3.5 w-3.5" />
                Coach IA
              </span>
              {settings?.geminiApiKey && (
                <button
                  onClick={refreshDailyMotivation}
                  disabled={aiBusy}
                  className="-mr-2 flex min-h-11 items-center gap-1 px-2 text-[13px] font-medium text-[#0A84FF] active:opacity-50 disabled:opacity-40"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${aiBusy ? 'animate-spin' : ''}`} />
                  Atualizar
                </button>
              )}
            </div>
            <p className="text-[15px] leading-relaxed text-white/90">{motivationText}</p>
          </div>
        </div>
      </div>

      {videoExercise && (
        <ExerciseVideoModal
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
      )}
    </div>
  );
}
