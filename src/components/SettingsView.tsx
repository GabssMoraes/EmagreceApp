import { useRef, useState } from 'react';
import { Download, ExternalLink, Save, Upload } from 'lucide-react';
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
  const [model, setModel] = useState(
    !settings?.geminiModel || settings.geminiModel.includes('2.5')
      ? 'auto'
      : settings.geminiModel
  );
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
    setSavedMsg('Alterações salvas!');
    setTimeout(() => setSavedMsg(''), 2500);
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
      setSavedMsg('Backup restaurado!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao importar backup.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-28">
      <div>
        <h1 className="text-[34px] font-bold leading-none tracking-tight text-white">
          Ajustes
        </h1>
      </div>

      {/* Seção IA Gemini — estilo iOS Settings */}
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
            Inteligência Artificial (Gemini)
          </span>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-medium text-[#0A84FF]"
          >
            Pegar chave
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="ios-card ios-grouped-divider overflow-hidden">
          <div className="px-4 py-3.5">
            <label className="block text-xs text-[#8E8E93]">Chave de API (salva só no iPhone)</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Cole sua chave AIza..."
              className="mt-1 w-full bg-transparent text-[15px] text-white placeholder-[#636366] outline-none"
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-3.5">
            <span className="text-[15px] text-white">Modelo</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="max-w-[65%] bg-transparent text-right text-[14px] font-medium text-[#30D158] outline-none"
            >
              <option value="auto" className="bg-[#1C1C1E] text-white">
                Automático (Último Flash)
              </option>
              <option value="gemini-flash-latest" className="bg-[#1C1C1E] text-white">
                Gemini Flash Latest
              </option>
              <option value="gemini-3.5-flash" className="bg-[#1C1C1E] text-white">
                Gemini 3.5 Flash
              </option>
              <option value="gemini-3.5-flash-lite" className="bg-[#1C1C1E] text-white">
                Gemini 3.5 Flash Lite
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Seção Perfil */}
      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Perfil de Treino
        </p>
        <div className="ios-card ios-grouped-divider overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-[15px] text-white">Objetivo</span>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as FitnessGoal)}
              className="bg-transparent text-right text-[15px] font-medium text-[#30D158] outline-none"
            >
              <option value="hypertrophy" className="bg-[#1C1C1E] text-white">Hipertrofia</option>
              <option value="fat_loss" className="bg-[#1C1C1E] text-white">Emagrecimento</option>
              <option value="strength" className="bg-[#1C1C1E] text-white">Força</option>
              <option value="conditioning" className="bg-[#1C1C1E] text-white">Condicionamento</option>
            </select>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-[15px] text-white">Dias por semana</span>
            <select
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              className="bg-transparent text-right text-[15px] font-medium text-[#30D158] outline-none"
            >
              {[2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d} className="bg-[#1C1C1E] text-white">
                  {d} dias
                </option>
              ))}
            </select>
          </div>
          <div className="px-4 py-3.5">
            <label className="block text-xs text-[#8E8E93]">Lesões ou limitações</label>
            <input
              type="text"
              value={limitations}
              onChange={(e) => setLimitations(e.target.value)}
              placeholder="Nenhuma"
              className="mt-1 w-full bg-transparent text-[15px] text-white placeholder-[#636366] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Regras de Regressão */}
      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Regressão por Inatividade (em dias)
        </p>
        <div className="ios-card ios-grouped-divider overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[15px] text-white">Aviso de perdas</span>
            <input
              type="number"
              min={3}
              value={warningDays}
              onChange={(e) => setWarningDays(Number(e.target.value))}
              className="w-16 rounded-lg bg-[#2C2C2E] px-2.5 py-1 text-right text-sm font-semibold text-white outline-none"
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[15px] text-white">Cair 1 nível</span>
            <input
              type="number"
              min={5}
              value={regressOneDays}
              onChange={(e) => setRegressOneDays(Number(e.target.value))}
              className="w-16 rounded-lg bg-[#2C2C2E] px-2.5 py-1 text-right text-sm font-semibold text-white outline-none"
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[15px] text-white">Cair 2 níveis</span>
            <input
              type="number"
              min={10}
              value={regressTwoDays}
              onChange={(e) => setRegressTwoDays(Number(e.target.value))}
              className="w-16 rounded-lg bg-[#2C2C2E] px-2.5 py-1 text-right text-sm font-semibold text-white outline-none"
            />
          </div>
        </div>
      </div>

      {savedMsg && (
        <p className="rounded-2xl bg-[#30D158]/15 py-3 text-center text-sm font-semibold text-[#30D158]">
          {savedMsg}
        </p>
      )}

      <button
        type="submit"
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#30D158] py-4 text-[16px] font-semibold text-black active:scale-[0.98]"
      >
        <Save className="h-4 w-4" />
        Salvar Ajustes
      </button>

      {/* Nutricionista */}
      <NutritionDocCard />

      {/* Backup */}
      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Backup dos Dados
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#1C1C1E] py-3.5 text-sm font-semibold text-[#0A84FF] active:scale-95"
          >
            <Download className="h-4 w-4" />
            Exportar
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#1C1C1E] py-3.5 text-sm font-semibold text-[#0A84FF] active:scale-95"
          >
            <Upload className="h-4 w-4" />
            Importar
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
