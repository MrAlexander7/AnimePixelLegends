import { useEffect, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Пресети команд та резервна копія JSON"
        className="w-full max-w-xl rounded-2xl border border-[#263554] bg-[#131B2E] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
            Пресети команд та резервна копія JSON
          </h2>
          <button
            type="button"
            aria-label="Закрити вікно пресетів"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </div>

        {/* Save new preset */}
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            aria-label="Назва нового пресету"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Назва пресету (напр. Пачка під Siege Golem)"
            className="min-h-11 flex-1 rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 text-xs text-[#F1F5F9]"
          />
          <button
            type="button"
            onClick={() => {
              onSavePreset(presetName);
              setStatusMsg('Пресет збережено в браузері');
            }}
            className="min-h-11 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
          >
            Зберегти поточну пачку
          </button>
        </div>

        {/* Saved presets list */}
        <div className="mt-4 flex max-h-48 flex-col gap-2 overflow-y-auto">
          {presets.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 py-2.5 text-xs"
            >
              <span className="font-semibold text-[#F1F5F9]">{p.name}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onLoadPreset(p.id);
                    onClose();
                  }}
                  className="min-h-9 rounded-lg bg-[#1A2540] px-3 font-medium text-[#F1F5F9] hover:bg-[#263554]"
                >
                  Завантажити
                </button>
                {presets.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Видалити пресет ${p.name}`}
                    onClick={() => onDeletePreset(p.id)}
                    className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-[#9FB0C7] hover:text-[#FDA4AF]"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* JSON Export / Import */}
        <div className="mt-5 border-t border-[#263554] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#9FB0C7]">
              Експорт / імпорт усіх збірок, «Мого Боксу» і кастомних речей
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const data = onExportJson();
                  setJsonText(data);
                  navigator.clipboard?.writeText(data).catch(() => undefined);
                  setStatusMsg('JSON згенеровано та скопійовано в буфер обміну');
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 font-medium text-[#F1F5F9] hover:bg-[#1A2540]"
              >
                <Download size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>Експортувати JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetStarter();
                  setStatusMsg('Скинуто до стартової мета-команди');
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-[#9FB0C7] hover:text-[#F1F5F9]"
              >
                <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>Скинути</span>
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder="Вставте сюди збережений JSON для відновлення..."
            className="font-mono-num mt-2.5 w-full rounded-xl border border-[#263554] bg-[#0B101B] p-3 text-[11px] text-[#F1F5F9] placeholder:text-[#9FB0C7]"
          />

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-[#9FB0C7]">{statusMsg ?? ''}</span>
            <button
              type="button"
              onClick={() => {
                const res = onImportJson(jsonText);
                setStatusMsg(res.ok ? 'Успішно імпортовано' : (res.errorUa ?? 'Помилка'));
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#1A2540] px-3.5 text-xs font-semibold text-[#F1F5F9] hover:bg-[#263554]"
            >
              <Upload size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>Імпортувати JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
