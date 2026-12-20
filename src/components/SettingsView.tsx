import { useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  KeyRound,
  Save,
  ShieldAlert,
  Upload
} from 'lucide-react';
import { exportBackupJson, importBackupJson } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import type { FitnessGoal } from '../types';
import { NutritionDocCard } from './NutritionDocCard';

export function SettingsView() {
  const profile = useAppStore((s) => s.profile);
  const settings = useAppStore((s) => s.settings);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const bootstrap = useAppStore((s) => s.bootstrap);

  const [apiKey, setApiKey] = useState(settings?.geminiApiKey ?? '');
  const [model, setModel] = useState(settings?.geminiModel ?? 'gemini-2.5-flash');
  const [goal, setGoal] = useState<FitnessGoal>(profile?.goal ?? 'hypertrophy');
  const [daysPerWeek, setDaysPerWeek] = useState(profile?.daysPerWeek ?? 4);
  const [limitations, setLimitations] = useState(profile?.limitations ?? '');
  const [warningDays, setWarningDays] = useState(
    profile?.inactivityRules.warningDays ?? 7
  );
  const [regressOneDays, setRegressOneDays] = useState(
    profile?.inactivityRules.regressOneDays ?? 14
  );
  const [regressTwoDays, setRegressTwoDays] = useState(
    profile?.inactivityRules.regressTwoDays ?? 28
  );
  const [savedMsg, setSavedMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!profile || !settings) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      geminiApiKey: apiKey.trim(),
      geminiModel: model
    });
    await updateProfile({
      goal,
      daysPerWeek,
      limitations: limitations.trim(),
      inactivityRules: {
        reminderDays: Math.max(2, Math.min(warningDays - 1, 4)),
        warningDays,
        regressOneDays: Math.max(warningDays + 1, regressOneDays),
        regressTwoDays: Math.max(regressOneDays + 1, regressTwoDays)
      }
    });
    setSavedMsg('Configurações salvas no seu aparelho!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleExport = async () => {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
      await bootstrap();
      setSavedMsg('Backup restaurado com sucesso!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao importar backup.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-white">Ajustes</h1>
        <p className="text-xs text-zinc-400">
          Tudo fica salvo localmente no seu iPhone.
        </p>
      </div>

      {/* API Gemini */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <KeyRound className="h-4 w-4 text-emerald-400" />
            API Gemini
          </div>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-emerald-400"
          >
            Gerar chave
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <p className="text-xs text-zinc-400">
          Sua chave nunca é enviada para servidores de terceiros — ela sai direto do seu celular
          para a API oficial do Google Gemini.
        </p>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Cole sua chave AIza..."
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
        />
        <div>
          <label className="mb-1 block text-xs text-zinc-400">Modelo</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
          >
            <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recomendado — rápido)</option>
            <option value="gemini-2.5-pro">Gemini 2.5 Pro (Mais detalhado)</option>
          </select>
        </div>
      </div>

      {/* Perfil */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Perfil de Treino</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Objetivo</label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as FitnessGoal)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white outline-none"
            >
              <option value="hypertrophy">Hipertrofia</option>
              <option value="fat_loss">Emagrecimento</option>
              <option value="strength">Força</option>
              <option value="conditioning">Condicionamento</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Dias / semana</label>
            <select
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white outline-none"
            >
              {[2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {d} dias
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-400">Lesões / limitações</label>
          <input
            type="text"
            value={limitations}
            onChange={(e) => setLimitations(e.target.value)}
            placeholder="Nenhuma"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none"
          />
        </div>
      </div>

      {/* Regras de Regressão */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          Regras de Perdas por Inatividade (dias)
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Aviso perdas</label>
            <input
              type="number"
              min={3}
              value={warningDays}
              onChange={(e) => setWarningDays(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Cai 1 nível</label>
            <input
              type="number"
              min={5}
              value={regressOneDays}
              onChange={(e) => setRegressOneDays(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Cai 2 níveis</label>
            <input
              type="number"
              min={10}
              value={regressTwoDays}
              onChange={(e) => setRegressTwoDays(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
      </div>

      {savedMsg && (
        <p className="rounded-xl bg-emerald-500/15 p-3 text-center text-xs font-semibold text-emerald-300">
          {savedMsg}
        </p>
      )}

      <button
        type="submit"
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-bold text-zinc-950 active:scale-[0.98]"
      >
        <Save className="h-4 w-4" />
        Salvar Configurações
      </button>

      {/* Documento da Nutricionista */}
      <NutritionDocCard />

      {/* Backup */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Backup dos seus dados</h2>
        <p className="text-xs text-zinc-400">
          Exporte um arquivo JSON periodicamente para nunca perder seu histórico se trocar de
          iPhone. (Sua chave Gemini não entra no backup por segurança.)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 text-xs font-semibold text-zinc-200 active:scale-95"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 text-xs font-semibold text-zinc-200 active:scale-95"
          >
            <Upload className="h-4 w-4 text-emerald-400" />
            Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </div>
    </form>
  );
}
