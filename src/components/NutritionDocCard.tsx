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

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'heic' || ext === 'heif') return `image/${ext}`;
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'txt') return 'text/plain';
  return 'application/pdf';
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
      alert('Arquivo muito grande (máx. 15 MB).');
      return;
    }

    const mimeType = inferMimeType(file);
    try {
      if (mimeType.startsWith('text/')) {
        const plainText = await file.text();
        await analyzeNutritionDocument({ fileName: file.name, mimeType, plainText });
      } else {
        const base64Data = await readFileAsBase64(file);
        await analyzeNutritionDocument({ fileName: file.name, mimeType, base64Data });
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao ler arquivo selecionado.');
    }
  };

  const handleAnalyzePaste = async () => {
    if (!pastedText.trim() || aiBusy) return;
    await analyzeNutritionDocument({
      fileName: 'Texto colado',
      mimeType: 'text/plain',
      plainText: pastedText.trim()
    });
    // Só limpa se a análise deu certo (evita perder o texto em caso de erro)
    if (useAppStore.getState().profile?.nutritionContext) {
      setPastedText('');
      setShowPaste(false);
    }
  };

  return (
    <div className="ios-card space-y-3.5 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A84FF]/15 text-[#0A84FF]">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-white">Nutricionista</p>
            <p className="text-[13px] text-[#8E8E93]">PDF, foto ou bioimpedância</p>
          </div>
        </div>
        {doc && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Remover o documento da nutricionista?')) void clearNutritionContext();
            }}
            disabled={aiBusy}
            aria-label="Remover documento"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90 active:text-[#FF453A] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!doc ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#0A84FF] text-[15px] font-semibold text-white active:scale-95 disabled:opacity-40"
            >
              <Upload className="h-4 w-4" />
              {aiBusy ? 'Lendo…' : 'Enviar'}
            </button>
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => setShowPaste((v) => !v)}
              className={`flex min-h-11 items-center justify-center rounded-full text-[15px] font-semibold active:scale-95 disabled:opacity-40 ${
                showPaste ? 'bg-white text-black' : 'bg-[#2C2C2E] text-white'
              }`}
            >
              Colar texto
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*,.heic,.txt"
            onChange={handleFileChange}
            className="hidden"
          />

          {!hasApiKey && (
            <p className="text-[13px] text-[#FF9F0A]">Requer chave Gemini em Ajustes.</p>
          )}

          {showPaste && (
            <div className="space-y-2 pt-1">
              <textarea
                rows={4}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Cole a bioimpedância ou recomendações…"
                className="w-full resize-none rounded-2xl bg-[#2C2C2E] p-3 text-[16px] text-white placeholder-[#636366] outline-none focus:ring-2 focus:ring-[#0A84FF]/50"
              />
              <button
                type="button"
                disabled={aiBusy || !pastedText.trim()}
                onClick={handleAnalyzePaste}
                className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#30D158] text-[15px] font-semibold text-black active:scale-[0.98] disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4" />
                {aiBusy ? 'Analisando…' : 'Analisar'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl bg-[#2C2C2E]/60 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#30D158]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{doc.fileName}</span>
          </div>
          <p className="text-[13px] leading-relaxed text-white/90">{doc.extractedSummary}</p>

          {doc.trainingRecommendations.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
                Ajustes no treino
              </p>
              <ul className="space-y-1 text-xs text-white/80">
                {doc.trainingRecommendations.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {doc.nutritionHighlights.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
                Pontos da dieta
              </p>
              <ul className="space-y-1 text-xs text-white/80">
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
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#30D158] text-[15px] font-semibold text-black active:scale-95 disabled:opacity-40"
            >
              <Sparkles className="h-4 w-4" />
              {aiBusy ? 'Atualizando…' : 'Atualizar treino'}
            </button>
            <button
              type="button"
              disabled={aiBusy || !hasApiKey}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-11 rounded-full bg-[#3A3A3C] px-5 text-[15px] font-semibold text-white active:scale-95 disabled:opacity-40"
            >
              Trocar
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/*,.heic,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>
      )}
    </div>
  );
}
