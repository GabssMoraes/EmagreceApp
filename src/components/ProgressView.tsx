import { Award, CheckCircle2, Flame, Lock, TrendingUp, Trophy } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { LEVELS, getLevelById, getNextLevel } from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';

function formatShortDate(isoDate: string) {
  const [, month, day] = isoDate.split('-');
  return day && month ? `${day}/${month}` : isoDate;
}

export function ProgressView() {
  const profile = useAppStore((s) => s.profile);
  const sessions = useAppStore((s) => s.sessions);

  if (!profile) return null;

  const currentLevel = getLevelById(profile.levelId);
  const nextLevel = getNextLevel(profile.levelId);
  const xpPct = nextLevel
    ? Math.min(
        100,
        Math.max(4, Math.round(((profile.xp - currentLevel.minXp) / (nextLevel.minXp - currentLevel.minXp)) * 100))
      )
    : 100;

  const chartData = [...sessions]
    .slice(0, 12)
    .reverse()
    .map((s) => ({
      date: formatShortDate(s.date),
      volume: s.totalVolumeKg
    }));

  const badges = [
    {
      title: 'Primeiro Passo',
      desc: '1º treino concluído',
      unlocked: sessions.length >= 1
    },
    {
      title: 'Consistência',
      desc: '5 treinos feitos',
      unlocked: sessions.length >= 5
    },
    {
      title: 'Em Chamas',
      desc: '7 dias de sequência',
      unlocked: profile.streakDays >= 7
    },
    {
      title: 'Evolução',
      desc: 'Chegar ao Iniciante II',
      unlocked: currentLevel.index >= 1
    }
  ];

  return (
    <div className="space-y-6 pb-28">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
          RESUMO
        </p>
        <h1 className="mt-0.5 text-[34px] font-bold leading-none tracking-tight text-white">
          Progresso
        </h1>
      </div>

      {/* 3 Métricas Principais estilo Apple Health */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="ios-card p-3.5">
          <Trophy className="h-4 w-4 text-[#30D158]" />
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">{sessions.length}</p>
          <p className="text-[11px] text-[#8E8E93]">Treinos</p>
        </div>
        <div className="ios-card p-3.5">
          <Flame className="h-4 w-4 text-[#FF9F0A]" />
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">{profile.streakDays}d</p>
          <p className="text-[11px] text-[#8E8E93]">Sequência</p>
        </div>
        <div className="ios-card p-3.5">
          <TrendingUp className="h-4 w-4 text-[#0A84FF]" />
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">{profile.xp}</p>
          <p className="text-[11px] text-[#8E8E93]">XP</p>
        </div>
      </div>

      {/* Nível atual em 2 segundos */}
      <div className="ios-card p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[17px] font-bold text-white">{currentLevel.label}</p>
          <span className="text-xs font-semibold tabular-nums text-[#30D158]">
            {nextLevel ? `faltam ${Math.max(0, nextLevel.minXp - profile.xp)} XP` : 'Nível máximo'}
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#30D158] transition-all"
            style={{ width: `${xpPct}%` }}
          />
        </div>
      </div>

      {/* Gráfico de Volume */}
      <div className="ios-card p-4">
        <p className="text-sm font-semibold text-white">Volume Total por Treino</p>
        <p className="mb-3 text-xs text-[#8E8E93]">Soma de carga × repetições (kg)</p>
        {chartData.length < 2 ? (
          <div className="rounded-2xl bg-[#2C2C2E]/40 py-10 text-center text-xs text-[#8E8E93]">
            Conclua pelo menos 2 treinos para ver o gráfico de evolução.
          </div>
        ) : (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#30D158" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#30D158" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#636366" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#636366" fontSize={11} tickLine={false} axisLine={false} width={38} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2C2C2E',
                    border: 'none',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#fff'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#30D158"
                  strokeWidth={2.5}
                  fill="url(#volFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Níveis */}
      <div>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Jornada de Níveis
        </h2>
        <div className="ios-card ios-grouped-divider overflow-hidden">
          {LEVELS.map((lvl) => {
            const reached = lvl.index <= currentLevel.index;
            const isCurrent = lvl.id === currentLevel.id;
            return (
              <div
                key={lvl.id}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                  isCurrent ? 'bg-[#30D158]/10' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {reached ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#30D158]" />
                  ) : (
                    <Lock className="h-5 w-5 shrink-0 text-[#636366]" />
                  )}
                  <div>
                    <p className="text-[15px] font-semibold text-white">
                      {lvl.label}
                      {isCurrent && (
                        <span className="ml-2 rounded-full bg-[#30D158] px-2 py-0.5 text-[10px] font-bold text-black">
                          ATUAL
                        </span>
                      )}
                    </p>
                    {isCurrent && (
                      <p className="mt-0.5 text-xs text-[#8E8E93]">{lvl.description}</p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium tabular-nums text-[#8E8E93]">
                  {lvl.minXp} XP
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conquistas */}
      <div>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Conquistas
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {badges.map((b) => (
            <div
              key={b.title}
              className={`ios-card p-3.5 ${b.unlocked ? '' : 'opacity-45'}`}
            >
              <Award
                className={`h-5 w-5 ${b.unlocked ? 'text-[#FF9F0A]' : 'text-[#636366]'}`}
              />
              <p className="mt-2 text-sm font-semibold text-white">{b.title}</p>
              <p className="text-xs text-[#8E8E93]">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Histórico */}
      {sessions.length > 0 && (
        <div>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
            Últimos Treinos
          </h2>
          <div className="ios-card ios-grouped-divider overflow-hidden">
            {sessions.slice(0, 8).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-white">{s.dayLabel}</p>
                  <p className="truncate text-xs text-[#8E8E93]">
                    {formatShortDate(s.date)} · {s.focus}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-sm font-semibold text-[#30D158]">+{s.xpEarned} XP</p>
                  <p className="text-xs text-[#8E8E93]">{s.totalVolumeKg} kg</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
