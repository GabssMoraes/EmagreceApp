import { AlertTriangle, CheckCircle2, ExternalLink, PlayCircle, X } from 'lucide-react';
import { findCatalogExercise, getYoutubeSearchUrl } from '../data/exerciseCatalog';
import type { PlannedExercise } from '../types';

interface ExerciseVideoModalProps {
  exercise: Pick<
    PlannedExercise,
    'exerciseId' | 'name' | 'muscleGroup' | 'equipment' | 'steps' | 'commonMistakes' | 'youtubeQuery' | 'notes'
  >;
  onClose: () => void;
}

export function ExerciseVideoModal({ exercise, onClose }: ExerciseVideoModalProps) {
  const catalog = findCatalogExercise(exercise.exerciseId) ?? findCatalogExercise(exercise.name);
  const steps = exercise.steps?.length ? exercise.steps : catalog?.steps ?? [
    'Ajuste a máquina ou postura mantendo a coluna neutra e o abdômen firme.',
    'Execute o movimento de forma controlada, especialmente na fase de descida (2–3s).',
    'Respire de forma constante e pare imediatamente se sentir dor aguda na articulação.'
  ];
  const mistakes = exercise.commonMistakes?.length
    ? exercise.commonMistakes
    : catalog?.commonMistakes ?? [
        'Usar peso excessivo sacrificando a postura.',
        'Fazer o movimento rápido demais usando impulso.'
      ];
  const youtubeUrl = getYoutubeSearchUrl(
    exercise.youtubeQuery ?? catalog?.youtubeQuery ?? `como fazer ${exercise.name} execucao correta`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-900 p-5 pb-safe sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide text-emerald-400">
              {exercise.muscleGroup}
            </span>
            <h3 className="mt-1 text-xl font-bold text-white">{exercise.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-zinc-800 p-2 text-zinc-400 active:scale-95"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-5 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-red-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition active:scale-[0.98]"
        >
          <PlayCircle className="h-5 w-5" />
          Assistir vídeo de execução no YouTube
          <ExternalLink className="h-4 w-4 opacity-80" />
        </a>

        {exercise.notes && (
          <div className="mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
            <strong className="font-semibold text-emerald-300">Dica do plano: </strong>
            {exercise.notes}
          </div>
        )}

        <div className="mb-5">
          <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-zinc-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Passo a passo da execução
          </h4>
          <ol className="space-y-2.5">
            {steps.map((step, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-xl bg-zinc-800/70 p-3 text-sm leading-relaxed text-zinc-200"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Erros comuns a evitar (anti-lesão)
          </h4>
          <ul className="space-y-2">
            {mistakes.map((mistake, i) => (
              <li
                key={i}
                className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-100/90"
              >
                • {mistake}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
