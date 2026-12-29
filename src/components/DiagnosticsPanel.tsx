import { AlertTriangle, CheckCircle2, ArrowRight, MapPin } from 'lucide-react';
import type { DiagnosticFinding } from '../engine/advisorEngine';
import type { SlotTarget } from '../types/game';
import { formatSignedPct } from './uiHelpers';

interface DiagnosticsPanelProps {
  findings: DiagnosticFinding[];
  onApplyReplacement: (target: SlotTarget, entityId: string) => void;
  onOpenSlotPicker: (target: SlotTarget) => void;
}

export function DiagnosticsPanel({
  findings,
  onApplyReplacement,
  onOpenSlotPicker,
}: DiagnosticsPanelProps) {
  if (findings.length === 0) {
    return (
      <section className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#17191d] px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-sm text-[#eceef2]">
          <CheckCircle2 size={16} strokeWidth={1.5} className="text-[#5ec28b]" />
          <span>
            Критичних конфліктів у збірці немає — всі пасивки працюють, ролі збігаються і танк витримує бій
          </span>
        </div>
        <span className="text-xs text-[#6b7280]">
          Натисни на будь-який слот нижче, щоб знайти апгрейд за % імпакту
        </span>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#17191d] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle size={16} strokeWidth={1.5} className="text-[#d4a44a]" />
          <h2 className="text-sm font-medium text-[#eceef2]">
            Аналіз спорядження: що не підходить і на що замінити ({findings.length})
          </h2>
        </div>
        <span className="text-xs text-[#9ca3af]">
          Враховано як доступний фарм у грі, так і топові BiS варіанти
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
        {findings.map((f) => {
          const borderAccent =
            f.severity === 'critical'
              ? 'border-[#e06c6c]/35'
              : f.severity === 'warning'
                ? 'border-[#d4a44a]/30'
                : 'border-white/[0.08]';

          const badgeText =
            f.severity === 'critical'
              ? 'Критична втрата імпакту'
              : f.severity === 'warning'
                ? 'Невідповідний слот'
                : 'Порада з прогресії';

          const badgeColor =
            f.severity === 'critical'
              ? 'text-[#e06c6c]'
              : f.severity === 'warning'
                ? 'text-[#d4a44a]'
                : 'text-[#9ca3af]';

          return (
            <div
              key={f.id}
              className={`flex flex-col justify-between rounded-lg border ${borderAccent} bg-[#121418] p-4`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${badgeColor}`}>{badgeText}</span>
                  <button
                    type="button"
                    onClick={() => onOpenSlotPicker(f.slotTarget)}
                    className="text-xs text-[#9ca3af] underline-offset-2 hover:text-[#eceef2] hover:underline"
                  >
                    Усі варіанти для слота
                  </button>
                </div>
                <div className="mt-1 text-sm font-medium text-[#eceef2]">{f.titleUa}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#9ca3af]">{f.reasonUa}</p>
              </div>

              {f.replacements.length > 0 && (
                <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.06] pt-3">
                  {f.replacements.map((rep) => (
                    <div
                      key={rep.entityId}
                      className="flex flex-col gap-2 rounded-md border border-white/[0.06] bg-[#17191d] p-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-[#eceef2]">{rep.name}</span>
                          <span className="rounded bg-[#22262f] px-1.5 py-0.5 text-[11px] text-[#9ca3af]">
                            {rep.labelUa}
                          </span>
                          <span className="font-mono-num text-xs font-medium text-[#5ec28b]">
                            {formatSignedPct(rep.impactDeltaPct)} урону
                          </span>
                          {Math.abs(rep.ehpDeltaPct) >= 3 && (
                            <span className="font-mono-num text-xs text-[#9ca3af]">
                              ({formatSignedPct(rep.ehpDeltaPct)} EHP)
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-[#9ca3af]">
                          <MapPin size={12} strokeWidth={1.5} className="shrink-0 text-[#6b7280]" />
                          <span className="truncate">Де взяти: {rep.dropSourceUa}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={`Замінити на ${rep.name}`}
                        onClick={() => onApplyReplacement(f.slotTarget, rep.entityId)}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[#eceef2] px-3 text-xs font-medium text-[#111214] transition-colors hover:bg-white"
                      >
                        <span>Замінити на {rep.name}</span>
                        <ArrowRight size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
