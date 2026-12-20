import { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

export function NutritionDocCard() {
  const profile = useAppStore((s) => s.profile);
  const settings = useAppStore((s) => s.settings);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const analyzeNutritionDocument = useAppStore((s) => s.analyzeNutritionDocument);
  const clearNutritionContext = useAppStore((s) => s.clearNutritionContext);
  const regenerateWeeklyPlan = useAppStore((s) => s.regenerateWeeklyPlan);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showPaste, setShowPaste] = useState(false);
  const [pastedText, setPastedText] = useState('');

  if (!profile) return null;

  const doc = profile.nutritionContext;
  const hasApiKey = Boolean(settings?.geminiApiKey);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      alert('O arquivo é muito grande (máx. 15 MB). Tente enviar uma foto ou PDF menor.');
      return;
    }

    const mimeType = file.type || 'application/pdf';
    if (mimeType.startsWith('text/')) {
      const plainText = await file.text();
      await analyzeNutritionDocument({
        fileName: file.name,
        mimeType,
        plainText
      });
    } else {
      const base64Data = await readFileAsBase64(file);
      await analyzeNutritionDocument({
        fileName: file.name,
        mimeType,
        base64Data
      });
    }
  };

  const handleAnalyzePaste = async () => {
    if (!pastedText.trim()) return;
    await analyzeNutritionDocument({
      fileName: 'Resumo colado manualmente',
      mimeType: 'text/plain',
      plainText: pastedText.trim()
    });
    setPastedText('');
    setShowPaste(false);
  };

  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <FileText className="h-4 w-4 text-emerald-400" />
          Documento da Nutricionista / Bioimpedância
        </div>
        {doc && (
          <button
            type="button"
            onClick={clearNutritionContext}
            className="rounded-lg bg-zinc-800 p-1.5 text-zinc-400 active:text-red-400"
            title="Remover documento"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <p className="text-xs text-zinc-400">
        Envie o PDF ou uma foto do seu plano alimentar / exame de bioimpedância. O Gemini lê suas
        metas de perda de gordura e massa magra e adapta seus treinos automaticamente.
      </p>

      {!doc ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 py-2.5 text-xs font-semibold text-emerald-300 active:scale-95 disabled:opacity-40"
            >
              <Upload className="h-4 w-4" />
              {aiBusy ? 'Lendo...' : 'Enviar PDF / Foto'}
            </button>
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => setShowPaste((v) => !v)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 text-xs font-semibold text-zinc-300 active:scale-95 disabled:opacity-40"
            >
              Colar texto
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*,.txt"
            onChange={handleFileChange}
            className="hidden"
          />

          {!hasApiKey && (
            <p className="text-[11px] text-amber-300/90">
              Cole sua chave da API Gemini nos Ajustes para habilitar a leitura de documentos.
            </p>
          )}

          {showPaste && (
            <div className="space-y-2 pt-1">
              <textarea
                rows={4}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Cole aqui os dados da bioimpedância ou recomendações da nutricionista..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-xs text-white outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                disabled={aiBusy || !pastedText.trim()}
                onClick={handleAnalyzePaste}
                className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-bold text-zinc-950 disabled:opacity-40"
              >
                {aiBusy ? 'Analisando...' : 'Analisar texto com Gemini'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-emerald-500/25 bg-zinc-950/80 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{doc.fileName}</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-200">{doc.extractedSummary}</p>

          {doc.trainingRecommendations.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Ajustes aplicados ao treino
              </p>
              <ul className="space-y-1 text-xs text-zinc-300">
                {doc.trainingRecommendations.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {doc.nutritionHighlights.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Pontos da dieta / meta
              </p>
              <ul className="space-y-1 text-xs text-zinc-300">
                {doc.nutritionHighlights.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => regenerateWeeklyPlan(true)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-zinc-950 active:scale-95 disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiBusy ? 'Atualizando...' : 'Atualizar treino com isso'}
            </button>
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 active:scale-95"
            >
              Trocar
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/*,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>
      )}
    </div>
  );
}
