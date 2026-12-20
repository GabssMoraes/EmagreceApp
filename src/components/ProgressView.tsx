import { Award, Calendar, CheckCircle2, Lock, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { LEVELS, getLevelById } from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';

export function ProgressView() {
  const profile = useAppStore((s) => s.profile);
  const sessions = useAppStore((s) => s.sessions);

  if (!profile) return null;

  const currentLevel = getLevelById(profile.levelId);

  const chartData = [...sessions]
    .slice(0, 12)
    .reverse()
    .map((s) => ({
      date: s.date.slice(5),
      volume: s.totalVolumeKg
    }));

  const badges = [
    {
      title: 'Primeiro Passo',
      desc: 'Concluir o 1º treino',
      unlocked: sessions.length >= 1
    },
    {
      title: 'Ritmo Criado',
      desc: '5 treinos registrados',
      unlocked: sessions.length >= 5
    },
    {
      title: 'Fogo Constante',
      desc: 'Sequência de 7 dias',
      unlocked: profile.streakDays >= 7
    },
    {
      title: 'Subiu de Patente',
      desc: 'Chegar ao Iniciante II+',
      unlocked: currentLevel.index >= 1
    }
  ];

  return (
    <div className="space-y-5 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-white">Seu Progresso</h1>
        <p className="text-xs text-zinc-400">
          {sessions.length} treinos concluídos • {profile.consistentWeeks} semana(s) consistente(s)
        </p>
      </div>

      {/* Gráfico de Volume */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          Evolução de Volume Total (kg)
        </div>
        {chartData.length < 2 ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            Registre pelo menos 2 treinos para ver seu gráfico de evolução de cargas.
          </p>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid #3f3f46',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="volume"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10b981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Escada de Níveis */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">
          Jornada de Níveis (Iniciante → Avançado)
        </h2>
        <div className="space-y-2">
          {LEVELS.map((lvl) => {
            const reached = lvl.index <= currentLevel.index;
            const isCurrent = lvl.id === currentLevel.id;
            return (
              <div
                key={lvl.id}
                className={`flex items-center justify-between rounded-2xl border p-3 ${
                  isCurrent
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : reached
                      ? 'border-zinc-800 bg-zinc-950/70'
                      : 'border-zinc-800/60 bg-zinc-950/30 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {reached ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Lock className="h-4 w-4 text-zinc-500" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-white">
                      {lvl.label}{' '}
                      {isCurrent && (
                        <span className="ml-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          Atual
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-zinc-400">{lvl.description}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right text-[10px] text-zinc-500">
                  <p>{lvl.minXp} XP</p>
                  <p>{lvl.minConsistentWeeks} sem.</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conquistas */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Award className="h-4 w-4 text-amber-400" />
          Conquistas
        </div>
        <div className="grid grid-cols-2 gap-2">
          {badges.map((b) => (
            <div
              key={b.title}
              className={`rounded-2xl border p-3 ${
                b.unlocked
                  ? 'border-amber-500/30 bg-amber-500/10'
                  : 'border-zinc-800 bg-zinc-950/50 opacity-50'
              }`}
            >
              <p className="text-xs font-bold text-white">{b.title}</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Histórico */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Calendar className="h-4 w-4 text-emerald-400" />
          Histórico Recente
        </div>
        {sessions.length === 0 ? (
          <p className="text-xs text-zinc-500">Nenhum treino registrado ainda.</p>
        ) : (
          <div className="space-y-2">
            {sessions.slice(0, 10).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-2xl bg-zinc-950 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">
                    {s.dayLabel} • {s.focus}
                  </p>
                  <p className="text-[11px] text-zinc-400">{s.date}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-400">+{s.xpEarned} XP</p>
                  <p className="text-[11px] text-zinc-500">{s.totalVolumeKg} kg vol.</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
