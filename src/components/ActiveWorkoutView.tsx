import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellPlus,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Footprints,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  X
} from 'lucide-react';
import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import {
  buildCardioPlanForDay,
  calculateRestSeconds,
  evaluateLoadProgression
} from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { LoggedSet, PlannedExercise } from '../types';
import { downloadWorkoutReminderIcs } from '../utils/calendarReminder';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { RestTimerBanner, primeRestTimerAudio } from './RestTimerBanner';

type SetForm = { weight: number; reps: number; rpe: number; hadPain: boolean };

/** Campo numérico tolerante a vírgula (teclado pt-BR do iOS) e a campo vazio. */
function NumberField({
  value,
  onCommit,
  decimal = false,
  label
}: {
  value: number;
  onCommit: (n: number) => void;
  decimal?: boolean;
  label: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = String(value).replace('.', ',');
  return (
    <input
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      aria-label={label}
      value={draft ?? shown}
      onFocus={(e) => {
        setDraft(shown);
        const el = e.currentTarget;
        window.setTimeout(() => el.select(), 0);
      }}
      onChange={(e) => {
        const raw = e.target.value.replace(decimal ? /[^\d.,]/g : /\D/g, '');
        setDraft(raw);
        const n = Number(raw.replace(',', '.'));
        if (raw.trim() !== '' && Number.isFinite(n)) onCommit(n);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      className="w-16 bg-transparent text-center text-[28px] font-bold tabular-nums text-white outline-none"
    />
  );
}

const RPE_OPTIONS = [
  { label: 'Leve', value: 6 },
  { label: 'Bom', value: 7.5 },
  { label: 'Pesado', value: 8.5 },
  { label: 'Máximo', value: 9.5 }
];

const SWAP_REASONS = ['Máquina ocupada', 'Senti dor', 'Quero variar'];

export function ActiveWorkoutView() {
  const profile = useAppStore((s) => s.profile);
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const updateActiveExercises = useAppStore((s) => s.updateActiveExercises);
  const setActiveCardioCompleted = useAppStore((s) => s.setActiveCardioCompleted);
  const swapExerciseInActiveWorkout = useAppStore((s) => s.swapExerciseInActiveWorkout);
  const addExerciseToActiveWorkout = useAppStore((s) => s.addExerciseToActiveWorkout);
  const saveExerciseNote = useAppStore((s) => s.saveExerciseNote);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const workoutSummary = useAppStore((s) => s.workoutSummary);
  const dismissWorkoutSummary = useAppStore((s) => s.dismissWorkoutSummary);
  const cancelWorkout = useAppStore((s) => s.cancelWorkout);
  const finishWorkout = useAppStore((s) => s.finishWorkout);
  const getLastWeightForExercise = useAppStore((s) => s.getLastWeightForExercise);
  const getPreviousTopRepStreak = useAppStore((s) => s.getPreviousTopRepStreak);
  const getExerciseHistoryStats = useAppStore((s) => s.getExerciseHistoryStats);

  const [currentIdx, setCurrentIdx] = useState(0);
  // Chave por índice: o mesmo exercício pode aparecer 2x no dia sem compartilhar o formulário
  const [inputs, setInputs] = useState<Record<number, SetForm>>({});
  const [timer, setTimer] = useState<{ seconds: number; key: number } | null>(null);
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  const [customSwapReason, setCustomSwapReason] = useState('');
  const [addExerciseOpen, setAddExerciseOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [justLoggedSet, setJustLoggedSet] = useState(false);
  const [elapsedMin, setElapsedMin] = useState(0);
  const [cardioEndAt, setCardioEndAt] = useState<number | null>(null);
  const [cardioPausedSec, setCardioPausedSec] = useState<number | null>(null);
  const [cardioNow, setCardioNow] = useState(() => Date.now());
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setEditingNote(false);
  }, [currentIdx]);

  // Cronômetro total do treino (atualiza a cada 15s e ao voltar para o app)
  const startedAtIso = activeWorkout?.startedAt ?? null;
  useEffect(() => {
    if (!startedAtIso) return;
    const startMs = new Date(startedAtIso).getTime();
    if (Number.isNaN(startMs)) return;
    const update = () => setElapsedMin(Math.max(0, Math.floor((Date.now() - startMs) / 60000)));
    update();
    const id = window.setInterval(update, 15000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [startedAtIso]);

  // Mantém a tela do iPhone acesa durante o treino ativo (Screen Wake Lock API)
  const isTrainingActive = Boolean(activeWorkout && !workoutSummary);
  useEffect(() => {
    if (!isTrainingActive || !('wakeLock' in navigator)) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const wl = (
          navigator as unknown as {
            wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> };
          }
        ).wakeLock;
        if (!wl || cancelled) return;
        sentinel = await wl.request('screen');
      } catch {
        // iOS pode recusar em modo pouca energia — falha silenciosa
      }
    };

    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      if (sentinel) void sentinel.release().catch(() => {});
    };
  }, [isTrainingActive]);

  useEffect(() => {
    if (!cardioEndAt) return;
    const tick = () => setCardioNow(Date.now());
    const id = window.setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [cardioEndAt]);

  useEffect(() => {
    if (cardioEndAt && cardioEndAt <= cardioNow) {
      setCardioEndAt(null);
      setCardioPausedSec(0);
      setActiveCardioCompleted(true);
    }
  }, [cardioEndAt, cardioNow, setActiveCardioCompleted]);

  if (workoutSummary) {
    const { xpEarned, leveledUp, prCount, cardioCompleted, guidance, guidanceLoading } =
      workoutSummary;
    return (
      <div className="animate-in flex min-h-[82dvh] flex-col items-center justify-center py-6 text-center">
        <div className="relative mb-5 flex h-24 w-24 items-center justify-center">
          <div className="absolute inset-0 animate-pulse rounded-full bg-[#30D158]/20 blur-xl" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#32D74B]/25 to-[#00C7BE]/20 text-[#30D158] ring-1 ring-[#30D158]/30">
            <CheckCircle2 className="h-10 w-10" />
          </div>
        </div>
        <h2 className="text-[28px] font-bold tracking-tight text-white">Treino Concluído!</h2>
        <p className="mt-1.5 text-[15px] text-[#8E8E93]">
          Você ganhou <strong className="text-[#30D158]">+{xpEarned} XP</strong> hoje
          {cardioCompleted ? ' (incl. cardio)' : ''}.
        </p>
        {prCount > 0 && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFD60A]/15 px-4 py-1.5 text-[13px] font-semibold text-[#FFD60A]">
            <Trophy className="h-4 w-4" />
            {prCount === 1 ? '1 novo recorde pessoal!' : `${prCount} novos recordes pessoais!`}
          </div>
        )}
        {leveledUp && (
          <div className="mt-4 rounded-2xl bg-[#FF9F0A]/15 px-4 py-3 text-[13px] font-semibold text-[#FFD60A]">
            🎉 Você subiu de nível! Veja sua nova patente em Progresso.
          </div>
        )}

        {/* Agenda inteligente pós-treino */}
        <div className="ios-hero-card mt-6 w-full overflow-hidden text-left">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#30D158]">
              <Sparkles className="h-3.5 w-3.5" />
              Agenda da IA
            </span>
            {guidanceLoading && (
              <span className="text-[11px] font-medium text-[#8E8E93] animate-pulse">
                Personalizando…
              </span>
            )}
          </div>

          <div className="ios-grouped-divider">
            <div className="flex items-start gap-3 px-4 py-3.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#30D158]/15 text-[#30D158]">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#8E8E93]">Melhor dia e horário</p>
                <p className="text-[16px] font-bold text-white">{guidance.recommendedLabel}</p>
                <p className="truncate text-xs text-[#8E8E93]">{guidance.nextWorkoutLabel}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-3.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF9F0A]/15 text-[#FF9F0A]">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#8E8E93]">Prazo sem perder ganhos</p>
                <p className="text-[16px] font-bold text-[#FFD60A]">{guidance.deadlineLabel}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 bg-[#2C2C2E]/40 px-4 py-3">
            <p className="text-[13px] leading-relaxed text-white/85">{guidance.aiReason}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadWorkoutReminderIcs(guidance, profile?.minutesPerWorkout ?? 60)
          }
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0A84FF]/15 text-[15px] font-semibold text-[#0A84FF] active:scale-[0.98]"
        >
          <BellPlus className="h-4 w-4" />
          Lembrar no Calendário do iPhone
        </button>

        <button
          onClick={dismissWorkoutSummary}
          className="mt-3 w-full rounded-full bg-[#30D158] py-4 text-[17px] font-semibold text-black active:scale-95"
        >
          Voltar para Hoje
        </button>
      </div>
    );
  }

  if (!activeWorkout || !profile || activeWorkout.exercises.length === 0) return null;

  const safeIdx = Math.min(currentIdx, activeWorkout.exercises.length - 1);
  const ex = activeWorkout.exercises[safeIdx];
  const planned = activeWorkout.planDay.exercises[safeIdx];
  const totalExercises = activeWorkout.exercises.length;
  const totalSetsDone = activeWorkout.exercises.reduce((s, item) => s + item.sets.length, 0);
  const totalPlannedSets = activeWorkout.planDay.exercises.reduce(
    (s, item) => s + (item?.sets ?? 3),
    0
  );
  const workoutProgressPct =
    totalPlannedSets > 0
      ? Math.min(100, Math.round((totalSetsDone / totalPlannedSets) * 100))
      : 0;

  const handleFinish = async () => {
    if (totalSetsDone === 0 || finishing) return;
    setFinishing(true);
    setTimer(null);
    await finishWorkout();
    setFinishing(false);
  };

  const getForm = (exerciseId: string, defaultReps: number): SetForm => {
    if (inputs[safeIdx]) return inputs[safeIdx];
    return {
      weight: getLastWeightForExercise(exerciseId) || 10,
      reps: defaultReps,
      rpe: 7.5,
      hadPain: false
    };
  };

  const form = getForm(ex.exerciseId, ex.targetRepMin);
  const weightStep = ex.equipment === 'dumbbell' ? 1 : 2.5;
  const lbValue = Math.round(form.weight * 2.20462);
  const setWeightFromLb = (lb: number) => {
    const kg = Math.round(Math.max(0, lb) * 0.453592 * 2) / 2;
    updateForm({ weight: Math.min(500, kg) });
  };

  const updateForm = (patch: Partial<SetForm>) => {
    setInputs((prev) => ({
      ...prev,
      [safeIdx]: { ...form, ...patch }
    }));
  };

  const handleAddSet = () => {
    primeRestTimerAudio();
    const newSet: LoggedSet = {
      setNumber: ex.sets.length + 1,
      weightKg: ex.equipment === 'bodyweight' ? 0 : Math.max(0, form.weight),
      reps: Math.max(1, Math.round(form.reps)),
      rpe: form.rpe,
      hadPain: form.hadPain,
      completedAt: new Date().toISOString()
    };

    const nextExercises = activeWorkout.exercises.map((item, idx) =>
      idx === safeIdx ? { ...item, sets: [...item.sets, newSet] } : item
    );
    // Dor marcada vale só para a série registrada
    if (form.hadPain) updateForm({ hadPain: false });
    updateActiveExercises(nextExercises);

    const restSeconds = calculateRestSeconds(
      profile.goal,
      planned?.isCompound ?? ex.isCompound,
      form.rpe
    );
    setTimer({ seconds: restSeconds, key: Date.now() });
    setJustLoggedSet(true);
    window.setTimeout(() => setJustLoggedSet(false), 850);
  };

  const handleRemoveSet = (setIdx: number) => {
    const nextExercises = activeWorkout.exercises.map((item, idx) => {
      if (idx !== safeIdx) return item;
      const filtered = item.sets
        .filter((_, i) => i !== setIdx)
        .map((s, i) => ({ ...s, setNumber: i + 1 }));
      return { ...item, sets: filtered };
    });
    updateActiveExercises(nextExercises);
  };

  const rec =
    ex.sets.length > 0
      ? evaluateLoadProgression({
          sets: ex.sets,
          targetRepMin: ex.targetRepMin,
          targetRepMax: ex.targetRepMax,
          bodyRegion: ex.bodyRegion,
          isCompound: ex.isCompound,
          equipment: ex.equipment,
          levelId: profile.levelId,
          previousSessionsMetTopReps: getPreviousTopRepStreak(ex.exerciseId),
          readaptationWorkoutsRemaining: profile.readaptationWorkoutsRemaining
        })
      : null;

  const targetSets = planned?.sets ?? 3;
  const exerciseDone = ex.sets.length >= targetSets;
  const historyStats = getExerciseHistoryStats(ex.exerciseId);
  const hitPr =
    ex.equipment !== 'bodyweight' &&
    historyStats.bestWeightKg > 0 &&
    ex.sets.some((s) => s.weightKg > historyStats.bestWeightKg);

  const dayCardio =
    activeWorkout.planDay.cardio ??
    buildCardioPlanForDay(profile, activeWorkout.planDay.focus, 0);
  const cardioTotalSec = dayCardio.durationMinutes * 60;
  const cardioRemainingSec = cardioEndAt
    ? Math.max(0, Math.ceil((cardioEndAt - cardioNow) / 1000))
    : (cardioPausedSec ?? cardioTotalSec);
  const cardioMins = Math.floor(cardioRemainingSec / 60);
  const cardioSecs = cardioRemainingSec % 60;
  const cardioFormatted = `${String(cardioMins).padStart(2, '0')}:${String(cardioSecs).padStart(2, '0')}`;

  const handleConfirmSwap = async (reason: string) => {
    setSwapOpen(false);
    setCustomSwapReason('');
    setInputs((prev) => {
      const next = { ...prev };
      delete next[safeIdx];
      return next;
    });
    await swapExerciseInActiveWorkout(safeIdx, reason.trim() || 'Máquina ocupada');
  };

  return (
    <div className="space-y-5 pb-40">
      {/* Barra superior limpa */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            if (totalSetsDone === 0 || window.confirm('Deseja cancelar o treino atual?')) {
              cancelWorkout();
            }
          }}
          className="-ml-1 flex min-h-11 items-center gap-1 px-1 text-[17px] text-[#0A84FF] active:opacity-50"
        >
          <ArrowLeft className="h-5 w-5" />
          Sair
        </button>
        <span className="text-[13px] font-semibold tabular-nums text-[#8E8E93]">
          {safeIdx + 1}/{totalExercises} · {elapsedMin} min
        </span>
        <button
          onClick={handleFinish}
          disabled={totalSetsDone === 0 || finishing}
          className="-mr-1 min-h-11 px-1 text-[17px] font-semibold text-[#30D158] active:opacity-50 disabled:opacity-30"
        >
          Finalizar
        </button>
      </div>

      {/* Barra fina de progresso total do treino */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#32D74B] to-[#00C7BE] transition-[width] duration-500 ease-out"
          style={{ width: `${workoutProgressPct}%` }}
        />
      </div>

      {/* Navegação rápida entre os exercícios do dia */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {activeWorkout.exercises.map((item, idx) => {
          const isCurrent = idx === safeIdx;
          const isDone = item.sets.length >= (activeWorkout.planDay.exercises[idx]?.sets ?? 3);
          return (
            <button
              key={`${item.exerciseId}-${idx}`}
              onClick={() => setCurrentIdx(idx)}
              aria-label={`Exercício ${idx + 1}: ${item.name}`}
              className={`flex h-9 min-w-[36px] shrink-0 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold transition active:scale-90 ${
                isCurrent
                  ? 'bg-white text-black'
                  : isDone
                    ? 'bg-[#30D158]/20 text-[#30D158]'
                    : 'bg-[#1C1C1E] text-[#8E8E93]'
              }`}
            >
              {isDone && !isCurrent ? <Check className="h-3.5 w-3.5" /> : idx + 1}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setAddSearch('');
            setAddExerciseOpen(true);
          }}
          aria-label="Adicionar exercício extra"
          className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-[#1C1C1E] px-3 text-xs font-semibold text-[#0A84FF] active:scale-90"
        >
          <Plus className="h-3.5 w-3.5" />
          Exercício
        </button>
      </div>

      {/* Cabeçalho do Exercício Atual */}
      <div className="ios-card p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#30D158]">
          {ex.muscleGroup} •{' '}
          {exerciseDone
            ? `${ex.sets.length} de ${targetSets} séries ✓`
            : `Série ${ex.sets.length + 1} de ${targetSets}`}
        </p>
        <h2 className="mt-1 text-[24px] font-bold leading-tight tracking-tight text-white">
          {ex.name}
        </h2>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] tabular-nums text-[#8E8E93]">
          <span>{ex.targetRepMin}–{ex.targetRepMax} reps</span>
          {historyStats.lastSetLabel && (
            <span>• Última vez: <strong className="text-white/90">{historyStats.lastSetLabel}</strong></span>
          )}
        </div>
        {hitPr && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#FFD60A]/15 px-3 py-1 text-xs font-semibold text-[#FFD60A]">
            <Trophy className="h-3.5 w-3.5" />
            Novo recorde pessoal!
          </div>
        )}

        {/* Atalhos da academia: sempre visíveis com rótulo */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={!planned}
            onClick={() => planned && setVideoExercise(planned)}
            className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#0A84FF]/15 text-[12px] font-semibold text-[#0A84FF] active:scale-95 disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-current" />
            Como fazer
          </button>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => setSwapOpen(true)}
            className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#2C2C2E] text-[12px] font-semibold text-white active:scale-95 disabled:opacity-40"
          >
            <Repeat className={`h-4 w-4 ${aiBusy ? 'animate-spin' : ''}`} />
            {aiBusy ? 'Trocando…' : 'Trocar máq.'}
          </button>
          <button
            type="button"
            onClick={() => {
              setNoteDraft(profile.exerciseNotes?.[ex.exerciseId] ?? '');
              setEditingNote((v) => !v);
            }}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[12px] font-semibold active:scale-95 ${
              profile.exerciseNotes?.[ex.exerciseId]
                ? 'bg-[#FF9F0A]/15 text-[#FF9F0A]'
                : 'bg-[#2C2C2E] text-white'
            }`}
          >
            <Pencil className="h-4 w-4" />
            Nota ajuste
          </button>
        </div>

        {/* Nota fixa do exercício (ex: altura do banco / ajuste da máquina) */}
        {(editingNote || profile.exerciseNotes?.[ex.exerciseId]) && (
        <div className="mt-3 rounded-xl bg-[#FF9F0A]/10 px-3 py-2.5">
          {editingNote ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void saveExerciseNote(ex.exerciseId, noteDraft);
                    setEditingNote(false);
                  }
                }}
                placeholder="Ex: banco furo 4, pegada média…"
                className="min-h-10 flex-1 rounded-xl bg-[#2C2C2E] px-3 text-[15px] text-white placeholder-[#636366] outline-none focus:ring-2 focus:ring-[#30D158]"
              />
              <button
                type="button"
                onClick={async () => {
                  await saveExerciseNote(ex.exerciseId, noteDraft);
                  setEditingNote(false);
                }}
                className="min-h-10 rounded-xl bg-[#30D158] px-3.5 text-xs font-semibold text-black active:scale-95"
              >
                Salvar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNoteDraft(profile.exerciseNotes?.[ex.exerciseId] ?? '');
                setEditingNote(true);
              }}
              className="flex w-full items-center justify-between gap-2 text-left text-xs text-[#8E8E93] active:opacity-70"
            >
              <span className="truncate">
                {profile.exerciseNotes?.[ex.exerciseId] ? (
                  <>
                    <strong className="text-white/90">Ajuste:</strong>{' '}
                    {profile.exerciseNotes[ex.exerciseId]}
                  </>
                ) : (
                  'Adicionar nota de ajuste (ex: banco no furo 4)'
                )}
              </span>
              <Pencil className="h-3.5 w-3.5 shrink-0 text-[#FF9F0A]/70" />
            </button>
          )}
        </div>
        )}
      </div>

      {/* Controles grandes para usar com o dedão na academia */}
      <div className="ios-card space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          {ex.equipment !== 'bodyweight' && (
            <div className="rounded-2xl bg-[#2C2C2E]/70 p-3 text-center">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#8E8E93]">
                  Carga ({weightUnit})
                </p>
                <button
                  type="button"
                  onClick={() => setWeightUnit((u) => (u === 'kg' ? 'lb' : 'kg'))}
                  className="rounded-full bg-[#3A3A3C] px-2 py-0.5 text-[10px] font-bold uppercase text-[#0A84FF] active:scale-90"
                >
                  {weightUnit === 'kg' ? 'lb' : 'kg'}
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    weightUnit === 'lb'
                      ? setWeightFromLb(lbValue - 5)
                      : updateForm({ weight: Math.max(0, form.weight - weightStep) })
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3A3A3C] text-white active:scale-90"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <NumberField
                  decimal={weightUnit === 'kg'}
                  label={`Carga em ${weightUnit}`}
                  value={weightUnit === 'lb' ? lbValue : form.weight}
                  onCommit={(n) =>
                    weightUnit === 'lb'
                      ? setWeightFromLb(n)
                      : updateForm({ weight: Math.min(500, Math.max(0, n)) })
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    weightUnit === 'lb'
                      ? setWeightFromLb(lbValue + 5)
                      : updateForm({ weight: Math.min(500, form.weight + weightStep) })
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3A3A3C] text-white active:scale-90"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {weightUnit === 'lb' && (
                <p className="mt-1 text-[11px] tabular-nums text-[#8E8E93]">
                  = {String(form.weight).replace('.', ',')} kg
                </p>
              )}
            </div>
          )}

          <div
            className={`rounded-2xl bg-[#2C2C2E]/70 p-3 text-center ${
              ex.equipment === 'bodyweight' ? 'col-span-2' : ''
            }`}
          >
            <p className="text-xs font-medium text-[#8E8E93]">Repetições</p>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => updateForm({ reps: Math.max(1, form.reps - 1) })}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3A3A3C] text-white active:scale-90"
              >
                <Minus className="h-4 w-4" />
              </button>
              <NumberField
                label="Repetições"
                value={form.reps}
                onCommit={(n) => updateForm({ reps: Math.min(100, Math.max(1, Math.round(n))) })}
              />
              <button
                type="button"
                onClick={() => updateForm({ reps: Math.min(100, form.reps + 1) })}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3A3A3C] text-white active:scale-90"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Esforço */}
        <div>
          <p className="mb-2 text-xs font-medium text-[#8E8E93]">Esforço</p>
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[#2C2C2E]/70 p-1">
            {RPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateForm({ rpe: opt.value })}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  form.rpe === opt.value
                    ? 'bg-white text-black shadow'
                    : 'text-[#8E8E93]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label
          className={`flex min-h-11 items-center justify-between rounded-2xl px-4 py-3 text-[15px] transition-colors ${
            form.hadPain ? 'bg-[#FF453A]/15 text-[#FF6961]' : 'bg-[#2C2C2E]/50 text-white/90'
          }`}
        >
          <span>Senti dor</span>
          <input
            type="checkbox"
            checked={form.hadPain}
            onChange={(e) => updateForm({ hadPain: e.target.checked })}
            className="h-5 w-5 accent-[#FF453A]"
          />
        </label>

        <button
          type="button"
          onClick={handleAddSet}
          className={`flex w-full items-center justify-center gap-2 rounded-full py-4 text-[17px] font-semibold transition active:scale-[0.98] ${
            justLoggedSet
              ? 'bg-[#30D158]/25 text-[#30D158] ring-1 ring-[#30D158]/50'
              : exerciseDone
                ? 'bg-[#2C2C2E] text-white'
                : 'bg-[#30D158] text-black'
          }`}
        >
          <Check className="h-5 w-5" strokeWidth={2.5} />
          {justLoggedSet
            ? 'Série salva!'
            : exerciseDone
              ? 'Série extra'
              : `Registrar Série ${ex.sets.length + 1}`}
        </button>
      </div>

      {/* Recomendação de Carga (anti-lesão) */}
      {rec && (
        <div
          className={`flex items-start gap-3 rounded-2xl p-4 text-[13px] leading-snug ${
            rec.action === 'increase'
              ? 'bg-[#30D158]/15 text-[#30D158]'
              : rec.action === 'decrease'
                ? 'bg-[#FF453A]/15 text-[#FF6961]'
                : 'bg-[#1C1C1E] text-[#EBEBF5]/80'
          }`}
        >
          {rec.action === 'increase' ? (
            <TrendingUp className="mt-0.5 h-5 w-5 shrink-0" />
          ) : rec.action === 'decrease' ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8E8E93]" />
          )}
          <div className="flex-1">
            <p className="font-semibold text-white">{rec.reason}</p>
            {rec.safetyWarning && <p className="mt-1 opacity-90">{rec.safetyWarning}</p>}
            {ex.equipment !== 'bodyweight' &&
              rec.suggestedWeightKg > 0 &&
              rec.suggestedWeightKg !== form.weight && (
                <button
                  type="button"
                  onClick={() =>
                    updateForm({
                      weight: rec.suggestedWeightKg,
                      reps: rec.nextTargetReps
                    })
                  }
                  className="mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-xs font-semibold text-white active:scale-95"
                >
                  Aplicar {String(rec.suggestedWeightKg).replace('.', ',')} kg × {rec.nextTargetReps} reps
                </button>
              )}
          </div>
        </div>
      )}

      {/* Séries registradas neste exercício */}
      {ex.sets.length > 0 && (
        <div className="ios-card overflow-hidden">
          <div className="border-b border-white/10 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
              Séries feitas
            </p>
          </div>
          <div className="ios-grouped-divider">
            {ex.sets.map((s, sIdx) => (
              <div
                key={sIdx}
                className="flex items-center justify-between py-1 pl-4 pr-2 text-[15px] tabular-nums"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#30D158]/20 text-xs font-bold text-[#30D158]">
                    {s.setNumber}
                  </span>
                  <span className="font-semibold text-white">
                    {ex.equipment === 'bodyweight' ? 'Peso corporal' : `${s.weightKg} kg`}
                  </span>
                  <span className="text-[#8E8E93]">× {s.reps} reps</span>
                </div>
                <button
                  onClick={() => handleRemoveSet(sIdx)}
                  aria-label={`Apagar série ${s.setNumber}`}
                  className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[#8E8E93] active:scale-90 active:text-[#FF453A]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cardio pós-treino interativo no último exercício */}
      {safeIdx === totalExercises - 1 && (
        <div className="ios-card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  activeWorkout.cardioCompleted
                    ? 'bg-[#30D158]/15 text-[#30D158]'
                    : 'bg-[#FF9F0A]/15 text-[#FF9F0A]'
                }`}
              >
                {activeWorkout.cardioCompleted ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                ) : (
                  <Footprints className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-white">
                  Cardio: {dayCardio.exercise} · {dayCardio.durationMinutes} min
                </p>
                <p className="text-xs text-[#FF9F0A]">
                  {dayCardio.when} · {dayCardio.intensity}
                </p>
              </div>
            </div>
            {(cardioEndAt || cardioPausedSec !== null) && (
              <span className="shrink-0 font-mono text-lg font-bold tabular-nums text-white">
                {cardioFormatted}
              </span>
            )}
          </div>

          <p className="text-[13px] leading-relaxed text-[#8E8E93]">{dayCardio.howTo}</p>

          <div className="flex gap-2">
            {cardioEndAt ? (
              <button
                type="button"
                onClick={() => {
                  setCardioPausedSec(cardioRemainingSec);
                  setCardioEndAt(null);
                }}
                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2C2C2E] text-[14px] font-semibold text-white active:scale-95"
              >
                <Pause className="h-4 w-4" />
                Pausar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const secs = cardioPausedSec && cardioPausedSec > 0 ? cardioPausedSec : cardioTotalSec;
                  const now = Date.now();
                  setCardioNow(now);
                  setCardioEndAt(now + secs * 1000);
                  setCardioPausedSec(null);
                }}
                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#FF9F0A]/15 text-[14px] font-semibold text-[#FF9F0A] active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                {cardioPausedSec && cardioPausedSec > 0 && cardioPausedSec < cardioTotalSec
                  ? 'Retomar'
                  : 'Timer'}
              </button>
            )}

            {(cardioEndAt || cardioPausedSec !== null) && (
              <button
                type="button"
                onClick={() => {
                  setCardioEndAt(null);
                  setCardioPausedSec(null);
                }}
                aria-label="Resetar timer de cardio"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveCardioCompleted(!activeWorkout.cardioCompleted)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold active:scale-95 ${
                activeWorkout.cardioCompleted
                  ? 'bg-[#30D158]/20 text-[#30D158]'
                  : 'bg-[#2C2C2E] text-white'
              }`}
            >
              <Check className="h-4 w-4" strokeWidth={2.5} />
              {activeWorkout.cardioCompleted ? 'Cardio feito' : 'Concluir (+15 XP)'}
            </button>
          </div>
        </div>
      )}

      {/* Próximo exercício ou Finalizar */}
      <div className="flex gap-2.5 pt-1">
        {safeIdx < totalExercises - 1 ? (
          <button
            type="button"
            onClick={() => setCurrentIdx(safeIdx + 1)}
            className={`flex w-full items-center justify-center gap-2 rounded-full py-4 text-[17px] font-semibold active:scale-[0.98] ${
              exerciseDone ? 'bg-[#30D158] text-black' : 'bg-[#1C1C1E] text-white'
            }`}
          >
            Próximo exercício
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={totalSetsDone === 0 || finishing}
            onClick={handleFinish}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#30D158] py-4 text-[17px] font-semibold text-black active:scale-[0.98] disabled:opacity-40"
          >
            <CheckCircle2 className="h-5 w-5" />
            {finishing ? 'Salvando…' : `Finalizar Treino · ${totalSetsDone} séries`}
          </button>
        )}
      </div>

      {timer && (
        <RestTimerBanner
          key={timer.key}
          initialSeconds={timer.seconds}
          timerKey={timer.key}
          onFinish={() => setTimer(null)}
        />
      )}

      {videoExercise && (
        <ExerciseVideoModal
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
      )}

      {swapOpen &&
        createPortal(
          <div
            className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4"
            onClick={() => setSwapOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="animate-sheet w-full max-w-md rounded-t-[28px] bg-[#1C1C1E] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 sm:rounded-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#30D158]">
                    Trocar agora
                  </p>
                  <h3 className="truncate text-[20px] font-bold text-white">{ex.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                {SWAP_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => handleConfirmSwap(reason)}
                    className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-[#2C2C2E] px-4 text-[15px] font-semibold text-white active:scale-[0.98]"
                  >
                    <span>{reason}</span>
                    <Repeat className="h-4 w-4 text-[#8E8E93]" />
                  </button>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={customSwapReason}
                  onChange={(e) => setCustomSwapReason(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customSwapReason.trim()) {
                      void handleConfirmSwap(customSwapReason);
                    }
                  }}
                  placeholder="Outro motivo (opcional)…"
                  className="min-h-11 flex-1 rounded-2xl bg-[#2C2C2E]/80 px-4 text-[16px] text-white placeholder-[#636366] outline-none focus:ring-2 focus:ring-[#30D158]"
                />
                <button
                  type="button"
                  disabled={!customSwapReason.trim()}
                  onClick={() => handleConfirmSwap(customSwapReason)}
                  className="min-h-11 rounded-2xl bg-[#30D158] px-4 text-[15px] font-semibold text-black active:scale-95 disabled:opacity-35"
                >
                  Trocar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {addExerciseOpen &&
        createPortal(
          <div
            className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4"
            onClick={() => setAddExerciseOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="animate-sheet flex max-h-[80dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[#1C1C1E] sm:rounded-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 px-5 pb-3 pt-3">
                <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-[20px] font-bold text-white">Adicionar exercício</h3>
                  <button
                    type="button"
                    onClick={() => setAddExerciseOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90"
                    aria-label="Fechar"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="Buscar exercício ou músculo…"
                  className="min-h-11 w-full rounded-2xl bg-[#2C2C2E] px-4 text-[16px] text-white placeholder-[#636366] outline-none focus:ring-2 focus:ring-[#30D158]"
                />
              </div>

              <div
                className="ios-grouped-divider min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                {EXERCISE_CATALOG.filter((item) => {
                  const q = addSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.name.toLowerCase().includes(q) ||
                    item.muscleGroup.toLowerCase().includes(q)
                  );
                }).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const newIdx = addExerciseToActiveWorkout(item.id);
                      setAddExerciseOpen(false);
                      if (newIdx !== null) setCurrentIdx(newIdx);
                    }}
                    className="flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left active:opacity-70"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-white">{item.name}</p>
                      <p className="text-xs capitalize text-[#8E8E93]">{item.muscleGroup}</p>
                    </div>
                    <Plus className="h-5 w-5 shrink-0 text-[#30D158]" />
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
