import { useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Save,
  ShieldAlert,
  Sparkles,
  Target,
  Upload
} from 'lucide-react';
import { exportBackupJson, importBackupJson } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import type { FitnessGoal } from '../types';

export function SettingsView() {
  const profile = useAppStore((s) => s.profile);
  const settings = useAppStore((s) => s.settings);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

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
  const [showKey, setShowKey] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!profile || !settings) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeWarn = Math.max(3, warningDays || 7);
    const safeReg1 = Math.max(safeWarn + 1, regressOneDays || 14);
    const safeReg2 = Math.max(safeReg1 + 1, regressTwoDays || 28);
    setWarningDays(safeWarn);
    setRegressOneDays(safeReg1);
    setRegressTwoDays(safeReg2);

    await updateSettings({
      geminiApiKey: apiKey.trim(),
      geminiModel: model
    });
    await updateProfile({
      goal,
      daysPerWeek,
      limitations: limitations.trim(),
      inactivityRules: {
        reminderDays: Math.max(2, Math.min(safeWarn - 1, 4)),
        warningDays: safeWarn,
        regressOneDays: safeReg1,
        regressTwoDays: safeReg2
      }
    });
    setSavedMsg('Salvo!');
    setTimeout(() => setSavedMsg(''), 2200);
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
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Restaurar backup substitui seus dados atuais. Continuar?')) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
      await bootstrap();
      setSavedMsg('Backup restaurado!');
      setTimeout(() => setSavedMsg(''), 2500);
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
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#BF5AF2]/15 text-[#BF5AF2]">
                <KeyRound className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <label className="block text-xs text-[#8E8E93]">Chave de API (salva só no iPhone)</label>
                <div className="mt-0.5 flex items-center gap-2">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Cole sua chave AIza…"
                    className="w-full bg-transparent text-[16px] text-white placeholder-[#636366] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8E8E93] active:bg-white/10"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-3.5">
            <span className="flex items-center gap-3 text-[15px] text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A84FF]/15 text-[#0A84FF]">
                <Sparkles className="h-4 w-4" />
              </span>
              Modelo
            </span>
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
            <span className="flex items-center gap-3 text-[15px] text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#30D158]/15 text-[#30D158]">
                <Target className="h-4 w-4" />
              </span>
              Objetivo
            </span>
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
            <span className="flex items-center gap-3 text-[15px] text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF9F0A]/15 text-[#FF9F0A]">
                <CalendarDays className="h-4 w-4" />
              </span>
              Dias por semana
            </span>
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
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF453A]/15 text-[#FF453A]">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <label className="block text-xs text-[#8E8E93]">Lesões ou limitações</label>
                <input
                  type="text"
                  value={limitations}
                  onChange={(e) => setLimitations(e.target.value)}
                  placeholder="Nenhuma"
                  className="mt-0.5 w-full bg-transparent text-[15px] text-white placeholder-[#636366] outline-none"
                />
              </div>
            </div>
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
            <span className="flex items-center gap-3 text-[15px] text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF9F0A]/15 text-[#FF9F0A]">
                <Clock className="h-4 w-4" />
              </span>
              Aviso de perdas
            </span>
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

      <button
        type="submit"
        className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-full py-3.5 text-[16px] font-semibold active:scale-[0.98] ${
          savedMsg ? 'bg-[#30D158]/20 text-[#30D158]' : 'bg-[#30D158] text-black'
        }`}
      >
        {savedMsg ? <Check className="h-5 w-5" /> : <Save className="h-4 w-4" />}
        {savedMsg || 'Salvar Ajustes'}
      </button>

      {/* Atalho: a gestão da dieta/PDF fica só na aba Plano */}
      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Nutricionista
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('plan')}
          className="ios-card flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left active:opacity-70"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A84FF]/15 text-[#0A84FF]">
              <FileText className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[15px] text-white">Dieta & Bioimpedância</span>
              <span className="block text-xs text-[#8E8E93]">
                {profile.nutritionContext ? 'Documento conectado' : 'Enviar PDF ou foto'}
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#636366]" />
        </button>
      </div>

      {/* Backup */}
      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Backup dos Dados
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#1C1C1E] text-[15px] font-semibold text-[#0A84FF] active:scale-95"
          >
            <Download className="h-4 w-4" />
            Exportar
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#1C1C1E] text-[15px] font-semibold text-[#0A84FF] active:scale-95"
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
