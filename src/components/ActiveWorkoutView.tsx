import { useEffect, useState } from 'react';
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
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp
} from 'lucide-react';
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

export function ActiveWorkoutView() {
  const profile = useAppStore((s) => s.profile);
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const updateActiveExercises = useAppStore((s) => s.updateActiveExercises);
  const workoutSummary = useAppStore((s) => s.workoutSummary);
  const dismissWorkoutSummary = useAppStore((s) => s.dismissWorkoutSummary);
  const cancelWorkout = useAppStore((s) => s.cancelWorkout);
  const finishWorkout = useAppStore((s) => s.finishWorkout);
  const getLastWeightForExercise = useAppStore((s) => s.getLastWeightForExercise);
  const getPreviousTopRepStreak = useAppStore((s) => s.getPreviousTopRepStreak);

  const [currentIdx, setCurrentIdx] = useState(0);
  // Chave por índice: o mesmo exercício pode aparecer 2x no dia sem compartilhar o formulário
  const [inputs, setInputs] = useState<Record<number, SetForm>>({});
  const [timer, setTimer] = useState<{ seconds: number; key: number } | null>(null);
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentIdx]);

  if (workoutSummary) {
    const { xpEarned, leveledUp, guidance, guidanceLoading } = workoutSummary;
    return (
      <div className="animate-in flex min-h-[82dvh] flex-col items-center justify-center py-6 text-center">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#30D158]/15 text-[#30D158]">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h2 className="text-[28px] font-bold tracking-tight text-white">Treino Concluído!</h2>
        <p className="mt-1.5 text-[15px] text-[#8E8E93]">
          Você ganhou <strong className="text-[#30D158]">+{xpEarned} XP</strong> hoje.
        </p>
        {leveledUp && (
          <div className="mt-4 rounded-2xl bg-[#FF9F0A]/15 px-4 py-3 text-[13px] font-semibold text-[#FFD60A]">
            🎉 Você subiu de nível! Veja sua nova patente em Progresso.
          </div>
        )}

        {/* Agenda inteligente pós-treino */}
        <div className="ios-card mt-6 w-full overflow-hidden text-left">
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
  const dayCardio =
    activeWorkout.planDay.cardio ??
    buildCardioPlanForDay(profile, activeWorkout.planDay.focus, 0);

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
          {safeIdx + 1} de {totalExercises}
        </span>
        <button
          onClick={handleFinish}
          disabled={totalSetsDone === 0 || finishing}
          className="-mr-1 min-h-11 px-1 text-[17px] font-semibold text-[#30D158] active:opacity-50 disabled:opacity-30"
        >
          Finalizar
        </button>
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
        <p className="mt-1 text-[15px] tabular-nums text-[#8E8E93]">
          {ex.targetRepMin}–{ex.targetRepMax} reps
        </p>

        {planned && (
          <button
            onClick={() => setVideoExercise(planned)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#0A84FF]/15 py-2.5 text-[15px] font-semibold text-[#0A84FF] active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            Como executar
          </button>
        )}
      </div>

      {/* Controles grandes para usar com o dedão na academia */}
      <div className="ios-card space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          {ex.equipment !== 'bodyweight' && (
            <div className="rounded-2xl bg-[#2C2C2E]/70 p-3 text-center">
              <p className="text-xs font-medium text-[#8E8E93]">Carga (kg)</p>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => updateForm({ weight: Math.max(0, form.weight - weightStep) })}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3A3A3C] text-white active:scale-90"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <NumberField
                  decimal
                  label="Carga em kg"
                  value={form.weight}
                  onCommit={(n) => updateForm({ weight: Math.min(500, Math.max(0, n)) })}
                />
                <button
                  type="button"
                  onClick={() => updateForm({ weight: Math.min(500, form.weight + weightStep) })}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3A3A3C] text-white active:scale-90"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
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
            exerciseDone ? 'bg-[#2C2C2E] text-white' : 'bg-[#30D158] text-black'
          }`}
        >
          <Check className="h-5 w-5" strokeWidth={2.5} />
          {exerciseDone ? 'Série extra' : `Registrar Série ${ex.sets.length + 1}`}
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
          <div>
            <p className="font-semibold text-white">{rec.reason}</p>
            {rec.safetyWarning && <p className="mt-1 opacity-90">{rec.safetyWarning}</p>}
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

      {/* Cardio pós-treino no último exercício */}
      {safeIdx === totalExercises - 1 && (
        <div className="ios-card space-y-2 p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF9F0A]/15 text-[#FF9F0A]">
              <Footprints className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-white">
                Cardio: {dayCardio.exercise} · {dayCardio.durationMinutes} min
              </p>
              <p className="text-xs text-[#FF9F0A]">
                {dayCardio.when} · {dayCardio.intensity}
              </p>
            </div>
          </div>
          <p className="text-[13px] leading-relaxed text-[#8E8E93]">{dayCardio.howTo}</p>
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
    </div>
  );
}
