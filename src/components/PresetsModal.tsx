import { useEffect, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { SquadLoadout } from '../types/game';

interface PresetsModalProps {
  currentName: string;
  presets: SquadLoadout[];
  onSavePreset: (name: string) => void;
  onLoadPreset: (id: string) => void;
  onDeletePreset: (id: string) => void;
  onResetStarter: () => void;
  onExportJson: () => string;
  onImportJson: (jsonStr: string) => { ok: boolean; errorUa?: string };
  onClose: () => void;
}

export function PresetsModal({
  currentName,
  presets,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onResetStarter,
  onExportJson,
  onImportJson,
  onClose,
}: PresetsModalProps) {
  const { t } = useI18n();
  const [presetName, setPresetName] = useState(currentName);
  const [jsonText, setJsonText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.presetsTitle}
        className="w-full max-w-xl rounded-2xl border border-white/[0.1] bg-[#14171E] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
            {t.presetsTitle}
          </h2>
          <button
            type="button"
            aria-label={t.closeBtnAria}
            onClick={onClose}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0D0F13] text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </div>

        {/* Save new preset */}
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            aria-label={t.presetNameAria}
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={t.presetNamePlaceholder}
            className="min-h-10 flex-1 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3.5 text-xs text-[#F1F5F9]"
          />
          <button
            type="button"
            onClick={() => {
              onSavePreset(presetName);
              setStatusMsg(t.presetSavedMsg);
            }}
            className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
          >
            {t.savePresetBtn}
          </button>
        </div>

        {/* Saved presets list */}
        <div className="mt-4 flex max-h-48 flex-col gap-2 overflow-y-auto">
          {presets.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0D0F13] px-3.5 py-2.5 text-xs"
            >
              <span className="font-semibold text-[#F1F5F9]">{p.name}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onLoadPreset(p.id);
                    onClose();
                  }}
                  className="min-h-9 rounded-lg bg-[#1B1F28] px-3 font-medium text-[#F1F5F9] hover:bg-[#252A36]"
                >
                  {t.loadBtn}
                </button>
                {presets.length > 1 && (
                  <button
                    type="button"
                    aria-label={`${t.deletePresetAria} ${p.name}`}
                    onClick={() => onDeletePreset(p.id)}
                    className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#FDA4AF]"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* JSON Export / Import */}
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#94A3B8]">{t.exportImportHint}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const data = onExportJson();
                  setJsonText(data);
                  navigator.clipboard?.writeText(data).catch(() => undefined);
                  setStatusMsg(t.jsonCopiedMsg);
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 font-medium text-[#F1F5F9] hover:bg-[#1B1F28]"
              >
                <Download size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>{t.exportJsonBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetStarter();
                  setStatusMsg(t.resetDoneMsg);
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>{t.resetBtn}</span>
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder={t.jsonPlaceholder}
            className="font-mono-num mt-2.5 w-full rounded-xl border border-white/[0.08] bg-[#0D0F13] p-3 text-[11px] text-[#F1F5F9] placeholder:text-[#94A3B8]"
          />

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-[#94A3B8]">{statusMsg ?? ''}</span>
            <button
              type="button"
              onClick={() => {
                const res = onImportJson(jsonText);
                setStatusMsg(res.ok ? t.importOkMsg : (res.errorUa ?? t.importErrFallback));
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#1B1F28] px-3.5 text-xs font-semibold text-[#F1F5F9] hover:bg-[#252A36]"
            >
              <Upload size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>{t.importJsonBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
