import { useState } from 'react';
import { X, Download, Upload, Trash2, RotateCcw } from 'lucide-react';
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/[0.1] bg-[#17191d] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#eceef2]">
            Пресети команд та резервна копія JSON
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121418] text-[#9ca3af] hover:text-[#eceef2]"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Save new preset */}
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Назва пресету (напр. Пачка під Siege Golem)"
            className="h-9 flex-1 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-xs text-[#eceef2]"
          />
          <button
            type="button"
            onClick={() => {
              onSavePreset(presetName);
              setStatusMsg('Пресет збережено в браузері');
            }}
            className="h-9 rounded-lg bg-[#eceef2] px-4 text-xs font-medium text-[#111214] hover:bg-white"
          >
            Зберегти поточну пачку
          </button>
        </div>

        {/* Saved presets list */}
        <div className="mt-4 flex max-h-48 flex-col gap-2 overflow-y-auto">
          {presets.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#121418] px-3.5 py-2.5 text-xs"
            >
              <span className="font-medium text-[#eceef2]">{p.name}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onLoadPreset(p.id);
                    onClose();
                  }}
                  className="rounded bg-[#232730] px-2.5 py-1 text-[#eceef2] hover:bg-[#2e333e]"
                >
                  Завантажити
                </button>
                {presets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeletePreset(p.id)}
                    className="text-[#9ca3af] hover:text-[#e06c6c]"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* JSON Export / Import */}
        <div className="mt-5 border-t border-white/[0.07] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#9ca3af]">Експорт / імпорт усіх збірок і кастомних речей</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const data = onExportJson();
                  setJsonText(data);
                  navigator.clipboard?.writeText(data).catch(() => undefined);
                  setStatusMsg('JSON згенеровано та скопійовано в буфер обміну');
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121418] px-3 text-[#eceef2] hover:bg-[#1e222a]"
              >
                <Download size={13} strokeWidth={1.5} />
                <span>Експортувати JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetStarter();
                  setStatusMsg('Скинуто до стартової мета-команди');
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121418] px-3 text-[#9ca3af] hover:text-[#eceef2]"
              >
                <RotateCcw size={13} strokeWidth={1.5} />
                <span>Скинути</span>
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder="Встав сюди збережений JSON для відновлення..."
            className="font-mono-num mt-2.5 w-full rounded-lg border border-white/[0.08] bg-[#111214] p-2.5 text-[11px] text-[#eceef2] placeholder:text-[#6b7280] focus:border-[#d4a44a] focus:outline-none"
          />

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-[#9ca3af]">{statusMsg ?? ''}</span>
            <button
              type="button"
              onClick={() => {
                const res = onImportJson(jsonText);
                setStatusMsg(res.ok ? 'Успішно імпортовано' : (res.errorUa ?? 'Помилка'));
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#121418] px-3 text-xs text-[#eceef2] hover:bg-[#1e222a]"
            >
              <Upload size={13} strokeWidth={1.5} />
              <span>Імпортувати JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
