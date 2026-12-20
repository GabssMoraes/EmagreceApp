import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Play, X } from 'lucide-react';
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
  const steps = exercise.steps?.length
    ? exercise.steps
    : catalog?.steps ?? [
        'Ajuste a máquina ou postura mantendo a coluna neutra e o abdômen firme.',
        'Faça o movimento controlado, segurando a descida por 2 a 3 segundos.',
        'Pare imediatamente se sentir dor aguda na articulação.'
      ];
  const mistakes = exercise.commonMistakes?.length
    ? exercise.commonMistakes
    : catalog?.commonMistakes ?? [
        'Usar peso excessivo sacrificando a postura.',
        'Usar impulso em vez de controlar o músculo alvo.'
      ];
  const youtubeUrl = getYoutubeSearchUrl(
    exercise.youtubeQuery ?? catalog?.youtubeQuery ?? `como fazer ${exercise.name} execucao correta`
  );

  // Trava o scroll do fundo enquanto o sheet está aberto (Safari iOS)
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-sheet flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[#1C1C1E] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho fixo do sheet */}
        <div className="shrink-0 px-5 pb-4 pt-3">
          <div className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#30D158]">
                {exercise.muscleGroup}
              </p>
              <h3 className="mt-0.5 text-[22px] font-bold leading-snug tracking-tight text-white">
                {exercise.name}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Corpo rolável separado do elemento animado (evita travar scroll no Safari iOS) */}
        <div
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#0A84FF] py-3.5 text-[15px] font-semibold text-white transition active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            Assistir vídeo no YouTube
          </a>

          {exercise.notes && (
            <div className="mb-5 rounded-2xl bg-[#30D158]/10 p-3.5 text-[13px] leading-relaxed text-[#30D158]">
              <strong>Dica:</strong> {exercise.notes}
            </div>
          )}

          <div className="mb-5">
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
              <CheckCircle2 className="h-4 w-4 text-[#30D158]" />
              Como fazer certo
            </h4>
            <div className="ios-grouped-divider overflow-hidden rounded-2xl bg-[#2C2C2E]/70">
              {steps.map((step, i) => (
                <div key={i} className="flex gap-3 p-3.5 text-[14px] leading-relaxed text-white/90">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30D158]/20 text-xs font-bold text-[#30D158]">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FF9F0A]">
              <AlertTriangle className="h-4 w-4 text-[#FF9F0A]" />
              Evite estes erros
            </h4>
            <div className="space-y-2">
              {mistakes.map((mistake, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[#FF9F0A]/10 p-3.5 text-[13px] leading-relaxed text-[#FFD60A]"
                >
                  {mistake}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
