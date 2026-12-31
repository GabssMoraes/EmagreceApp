import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Timer, X } from 'lucide-react';

interface RestTimerBannerProps {
  initialSeconds: number;
  timerKey?: number;
  onFinish: () => void;
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (sharedAudioCtx) return sharedAudioCtx;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  sharedAudioCtx = new AudioCtx();
  return sharedAudioCtx;
}

/** Chamar dentro de um toque do usuário: o Safari iOS só libera áudio após um gesto. */
export function primeRestTimerAudio() {
  try {
    const ctx = getAudioCtx();
    if (ctx?.state === 'suspended') void ctx.resume();
  } catch {
    // ignora
  }
}

function playBeep() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignora
  }
}

export function RestTimerBanner({ initialSeconds, onFinish }: RestTimerBannerProps) {
  // Baseado em timestamp: continua correto se o iPhone bloquear a tela ou o app for para 2º plano
  const [endAt, setEndAt] = useState(() => Date.now() + initialSeconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [total, setTotal] = useState(initialSeconds);
  const finishedRef = useRef(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const remaining = Math.max(0, Math.ceil((endAt - now) / 1000));

  useEffect(() => {
    if (remaining > 0 || finishedRef.current) return;
    finishedRef.current = true;
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    playBeep();
  }, [remaining]);

  const adjust = (deltaSec: number) => {
    const t = Date.now();
    const nextEnd = Math.max(t, endAt) + deltaSec * 1000;
    setEndAt(Math.max(t, nextEnd));
    setNow(t);
    if (deltaSec > 0) {
      finishedRef.current = false;
      setTotal((prev) => Math.max(prev, Math.ceil((nextEnd - t) / 1000)));
    }
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;
  const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;

  return (
    <div className="animate-in fixed inset-x-0 bottom-3 z-40 mx-auto max-w-md px-4 pb-safe">
      <div
        className={`overflow-hidden rounded-[26px] bg-[#1C1C1E]/90 shadow-2xl shadow-black backdrop-blur-2xl transition-shadow ${
          remaining === 0
            ? 'ring-2 ring-[#30D158]/80 shadow-[#30D158]/25 animate-pulse'
            : 'ring-1 ring-white/10'
        }`}
      >
        <div className="h-1 w-full bg-white/10">
          <div
            className="h-full bg-[#30D158] transition-[width] duration-300 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#30D158]/15 text-[#30D158]">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <p className={`text-[12px] font-medium ${remaining === 0 ? 'text-[#30D158]' : 'text-[#8E8E93]'}`}>
                {remaining === 0 ? 'Próxima série' : 'Descanso'}
              </p>
              <p className="text-[28px] font-bold leading-none tracking-tight tabular-nums text-white">
                {formatted}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => adjust(-15)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2C2C2E] text-white active:scale-90"
              aria-label="Menos 15 segundos"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => adjust(15)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2C2C2E] text-white active:scale-90"
              aria-label="Mais 15 segundos"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={onFinish}
              className="flex h-11 items-center gap-1 rounded-full bg-[#30D158] px-4 text-[15px] font-semibold text-black active:scale-95"
            >
              {remaining === 0 ? 'OK' : 'Pular'}
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
