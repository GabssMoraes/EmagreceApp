import { Suspense, lazy, useEffect } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Dumbbell,
  Settings,
  TrendingUp,
  X
} from 'lucide-react';
import { TodayView } from './components/TodayView';
import { useAppStore, type AppTab } from './store/useAppStore';

const ActiveWorkoutView = lazy(() =>
  import('./components/ActiveWorkoutView').then((m) => ({ default: m.ActiveWorkoutView }))
);
const OnboardingView = lazy(() =>
  import('./components/OnboardingView').then((m) => ({ default: m.OnboardingView }))
);
const PlanView = lazy(() =>
  import('./components/PlanView').then((m) => ({ default: m.PlanView }))
);
const ProgressView = lazy(() =>
  import('./components/ProgressView').then((m) => ({ default: m.ProgressView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Dumbbell }[] = [
  { id: 'today', label: 'Hoje', icon: Dumbbell },
  { id: 'plan', label: 'Plano', icon: CalendarDays },
  { id: 'progress', label: 'Progresso', icon: TrendingUp },
  { id: 'settings', label: 'Ajustes', icon: Settings }
];

export default function App() {
  const initialized = useAppStore((s) => s.initialized);
  const profile = useAppStore((s) => s.profile);
  const activeTab = useAppStore((s) => s.activeTab);
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const workoutSummary = useAppStore((s) => s.workoutSummary);
  const error = useAppStore((s) => s.error);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const clearError = useAppStore((s) => s.clearError);
  const bootstrap = useAppStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const inWorkout = Boolean(activeWorkout || workoutSummary);

  if (!initialized) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3.5 bg-black text-sm text-[#8E8E93]">
        <img
          src="/icon.svg"
          alt="IronAI"
          className="h-16 w-16 rounded-2xl shadow-lg shadow-[#30D158]/20 animate-pulse"
        />
        <span className="font-semibold tracking-tight text-white/90">IronAI</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-black" />}>
        <OnboardingView />
      </Suspense>
    );
  }

  return (
    <div className="min-h-dvh bg-black text-white">
      <main className="px-safe pt-safe mx-auto max-w-md">
        {error && (
          <div
            role="alert"
            className="animate-in sticky top-[max(0.5rem,env(safe-area-inset-top))] z-20 mb-5 flex items-start justify-between gap-3 rounded-2xl bg-[#3A1512]/95 p-3.5 text-[13px] text-[#FF6961] backdrop-blur-xl"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF453A]" />
              <span className="leading-snug">{error}</span>
            </div>
            <button
              onClick={clearError}
              aria-label="Fechar aviso"
              className="-m-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#FF6961] active:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div key={inWorkout ? 'workout' : activeTab} className="animate-fade">
          <Suspense
            fallback={
              <div className="flex min-h-[50dvh] items-center justify-center text-sm text-[#8E8E93]">
                Carregando…
              </div>
            }
          >
            {inWorkout ? (
              <ActiveWorkoutView />
            ) : activeTab === 'today' ? (
              <TodayView />
            ) : activeTab === 'plan' ? (
              <PlanView />
            ) : activeTab === 'progress' ? (
              <ProgressView />
            ) : (
              <SettingsView />
            )}
          </Suspense>
        </div>
      </main>

      {!inWorkout && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0A0A0A]/80 backdrop-blur-2xl backdrop-saturate-150 pb-safe">
          <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium tracking-tight transition-colors active:opacity-60 ${
                    active ? 'text-[#30D158]' : 'text-[#8E8E93]'
                  }`}
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      active ? 'bg-[#30D158]/15' : ''
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.3 : 1.7} />
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
