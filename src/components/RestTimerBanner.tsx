import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Timer, X } from 'lucide-react';

interface RestTimerBannerProps {
  initialSeconds: number;
  timerKey: number;
  onFinish: () => void;
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Ignora caso áudio esteja bloqueado no iOS sem interação recente
  }
}

export function RestTimerBanner({
  initialSeconds,
  timerKey,
  onFinish
}: RestTimerBannerProps) {
  const [remaining, setRemaining] = useState(initialSeconds);
  const [total, setTotal] = useState(initialSeconds);
  const finishedRef = useRef(false);

  useEffect(() => {
    setRemaining(initialSeconds);
    setTotal(initialSeconds);
    finishedRef.current = false;
  }, [initialSeconds, timerKey]);

  useEffect(() => {
    if (remaining <= 0) {
      if (!finishedRef.current) {
        finishedRef.current = true;
        if (navigator.vibrate) {
          navigator.vibrate([200, 100, 200]);
        }
        playBeep();
      }
      return;
    }

    const id = window.setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(id);
  }, [remaining]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;
  const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;

  return (
    <div className="fixed inset-x-0 bottom-20 z-40 mx-auto max-w-md px-4">
      <div className="overflow-hidden rounded-2xl border border-emerald-500/40 bg-zinc-900/95 shadow-2xl shadow-black/70 backdrop-blur-md">
        <div className="h-1 w-full bg-zinc-800">
          <div
            className="h-full bg-emerald-400 transition-all duration-1000"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-3 p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-400">
                {remaining === 0 ? 'Descanso concluído!' : 'Descanso recomendado'}
              </p>
              <p className="font-mono text-2xl font-bold text-white">{formatted}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setRemaining((r) => Math.max(0, r - 15))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 active:scale-95"
              title="-15s"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                setRemaining((r) => r + 15);
                setTotal((t) => Math.max(t, remaining + 15));
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 active:scale-95"
              title="+15s"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={onFinish}
              className="flex h-9 items-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-semibold text-zinc-950 active:scale-95"
            >
              {remaining === 0 ? 'Bora!' : 'Pular'}
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
