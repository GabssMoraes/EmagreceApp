import { useEffect } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Dumbbell,
  Settings,
  TrendingUp,
  X
} from 'lucide-react';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { OnboardingView } from './components/OnboardingView';
import { PlanView } from './components/PlanView';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import { useAppStore, type AppTab } from './store/useAppStore';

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
  const error = useAppStore((s) => s.error);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const clearError = useAppStore((s) => s.clearError);
  const bootstrap = useAppStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
        Carregando IronAI...
      </div>
    );
  }

  if (!profile) {
    return <OnboardingView />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <main className="mx-auto max-w-md px-4 pt-safe pt-5">
        {error && (
          <div className="mb-4 flex items-start justify-between gap-2 rounded-2xl border border-red-500/40 bg-red-500/15 p-3 text-xs text-red-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
            <button onClick={clearError} className="text-red-300">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeWorkout ? (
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
      </main>

      {!activeWorkout && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800/80 bg-zinc-950/90 backdrop-blur-lg pb-safe">
          <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-2">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                    active ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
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
