import { useState } from 'react';
import { X } from 'lucide-react';
import type { GearDef, PetAmuletDef, Rarity, Role } from '../types/game';

interface CustomEntityModalProps {
  onAddGear: (gear: GearDef) => void;
  onAddPetAmulet: (amulet: PetAmuletDef) => void;
  onClose: () => void;
}

export function CustomEntityModal({
  onAddGear,
  onAddPetAmulet,
  onClose,
}: CustomEntityModalProps) {
  const [kind, setKind] = useState<'gear' | 'petAmulet'>('gear');
  const [name, setName] = useState('');
  const [rarity, setRarity] = useState<Rarity>('Secret');
  const [role, setRole] = useState<Role>('DPS');
  const [dropSourceUa, setDropSourceUa] = useState('Новий Рейд / Івент');
  const [passiveUa, setPassiveUa] = useState('Новий бонус із останнього оновлення гри');

  // DPS stats
  const [atkMax, setAtkMax] = useState(95);
  const [critChanceMax, setCritChanceMax] = useState(28);
  const [critDmgMax, setCritDmgMax] = useState(84);
  const [bossDmg, setBossDmg] = useState(15);

  // Tank stats
  const [hpMax, setHpMax] = useState(1400);
  const [defMax, setDefMax] = useState(22);

  // Support stats
  const [energyGainMax, setEnergyGainMax] = useState(28);
  const [healingMax, setHealingMax] = useState(34);
  const [teamAuraAtk, setTeamAuraAtk] = useState(12);

  // Pet Amulet stats
  const [petBoostPct, setPetBoostPct] = useState(10);
  const [teamAtkPct, setTeamAtkPct] = useState(8);
  const [teamBossPct, setTeamBossPct] = useState(10);

  const clampNonNeg = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const slug = `custom-${cleanName.toLowerCase().replace(/[^a-z0-9а-яіїєґ]+/gi, '-')}-${Date.now()}`;

    if (kind === 'gear') {
      const safeHp = clampNonNeg(hpMax);
      const safeDef = clampNonNeg(defMax);
      const safeAtk = clampNonNeg(atkMax);
      const safeCc = clampNonNeg(critChanceMax);
      const safeCd = clampNonNeg(critDmgMax);
      const safeBoss = clampNonNeg(bossDmg);
      const safeEnergy = clampNonNeg(energyGainMax);
      const safeHeal = clampNonNeg(healingMax);
      const safeAuraAtk = clampNonNeg(teamAuraAtk);

      onAddGear({
        id: slug,
        name: cleanName,
        rarity,
        role,
        tier: 'S',
        acquisitionCategory: 'Raid',
        dropSourceUa: dropSourceUa.trim() || 'Додано користувачем',
        recommendedRoles: [role],
        bestForUa: `Кастомний предмет для ролі ${role}`,
        statRangesBase:
          role === 'Tank'
            ? {
                hpFlat: [Math.round(safeHp * 0.65), safeHp],
                defensePct: [Math.round(safeDef * 0.65), safeDef],
              }
            : role === 'Support'
              ? {
                  hpFlat: [Math.round(safeHp * 0.4), Math.round(safeHp * 0.65)],
                  energyGainPct: [Math.round(safeEnergy * 0.65), safeEnergy],
                  healingPct: [Math.round(safeHeal * 0.65), safeHeal],
                }
              : {
                  atkFlat: [Math.round(safeAtk * 0.65), safeAtk],
                  critChancePct: [Math.round(safeCc * 0.65), safeCc],
                  critDmgPct: [Math.round(safeCd * 0.65), safeCd],
                  ...(safeBoss > 0 ? { bossDmgPct: [safeBoss, safeBoss] } : {}),
                },
        ...(role === 'Support' && safeAuraAtk > 0
          ? { teamAura: { atkPct: safeAuraAtk } }
          : {}),
        passiveUa: passiveUa.trim() || 'Кастомна пасивка',
        tagsUa: ['кастом', 'нове'],
        isCustom: true,
      });
    } else {
      const safePetBoost = clampNonNeg(petBoostPct);
      const safeTeamAtk = clampNonNeg(teamAtkPct);
      const safeTeamBoss = clampNonNeg(teamBossPct);
      onAddPetAmulet({
        id: slug,
        name: cleanName,
        rarity,
        acquisitionCategory: 'Event',
        dropSourceUa: dropSourceUa.trim() || 'Додано користувачем',
        petStatMultiplierPct: safePetBoost,
        teamModifiers: {
          ...(safeTeamAtk > 0 ? { atkPct: safeTeamAtk } : {}),
          ...(safeTeamBoss > 0 ? { bossDmgPct: safeTeamBoss } : {}),
        },
        recommendedRoles: [role],
        summaryUa: passiveUa.trim() || 'Кастомний амулет пета',
        tagsUa: ['кастом', 'амулет'],
        isCustom: true,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Додати нову річ у базу"
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-white/[0.1] bg-[#17191d] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#eceef2]">
            Додати нову річ у базу (після апдейту гри)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121418] text-[#9ca3af] hover:text-[#eceef2]"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setKind('gear')}
            className={`h-8 flex-1 rounded-lg text-xs font-medium ${
              kind === 'gear'
                ? 'bg-[#eceef2] text-[#111214]'
                : 'bg-[#121418] text-[#9ca3af]'
            }`}
          >
            Спорядження героя (Gear)
          </button>
          <button
            type="button"
            onClick={() => setKind('petAmulet')}
            className={`h-8 flex-1 rounded-lg text-xs font-medium ${
              kind === 'petAmulet'
                ? 'bg-[#eceef2] text-[#111214]'
                : 'bg-[#121418] text-[#9ca3af]'
            }`}
          >
            Амулет пета (Pet Charm)
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="text-[#9ca3af]">Назва предмета в грі</span>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Напр. Void Reaper Scythe або Lunar Pet Amulet"
              className="h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2] focus:border-[#d4a44a] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[#9ca3af]">Рідкість</span>
              <select
                aria-label="Рідкість"
                value={rarity}
                onChange={(e) => setRarity(e.target.value as Rarity)}
                className="h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
              >
                {(['Divine', 'Secret', 'Limited', 'Mythic', 'Legendary', 'Epic'] as const).map(
                  (r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ),
                )}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[#9ca3af]">Основна роль</span>
              <select
                aria-label="Основна роль"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
              >
                <option value="DPS">DPS</option>
                <option value="Tank">Tank</option>
                <option value="Support">Support</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[#9ca3af]">Де вибити / Як отримати</span>
            <input
              type="text"
              value={dropSourceUa}
              onChange={(e) => setDropSourceUa(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
            />
          </label>

          {kind === 'gear' ? (
            role === 'Tank' ? (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс базовий HP (+0 S/X)</span>
                  <input
                    type="number"
                    min={0}
                    value={hpMax}
                    onChange={(e) => setHpMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс базова Броня % (+0)</span>
                  <input
                    type="number"
                    min={0}
                    value={defMax}
                    onChange={(e) => setDefMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
              </div>
            ) : role === 'Support' ? (
              <div className="grid grid-cols-3 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс Energy Gain %</span>
                  <input
                    aria-label="Макс Energy Gain %"
                    type="number"
                    min={0}
                    value={energyGainMax}
                    onChange={(e) => setEnergyGainMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс Лікування %</span>
                  <input
                    type="number"
                    min={0}
                    value={healingMax}
                    onChange={(e) => setHealingMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Аура ATK пачці %</span>
                  <input
                    type="number"
                    min={0}
                    value={teamAuraAtk}
                    onChange={(e) => setTeamAuraAtk(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс ATK (+0 S/X)</span>
                  <input
                    type="number"
                    min={0}
                    value={atkMax}
                    onChange={(e) => setAtkMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Бонус по босах %</span>
                  <input
                    type="number"
                    min={0}
                    value={bossDmg}
                    onChange={(e) => setBossDmg(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс Крит Шанс %</span>
                  <input
                    type="number"
                    min={0}
                    value={critChanceMax}
                    onChange={(e) => setCritChanceMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[#9ca3af]">Макс Крит Урон %</span>
                  <input
                    type="number"
                    min={0}
                    value={critDmgMax}
                    onChange={(e) => setCritDmgMax(Number(e.target.value))}
                    className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                  />
                </label>
              </div>
            )
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[#9ca3af]">Буст пета %</span>
                <input
                  type="number"
                  min={0}
                  value={petBoostPct}
                  onChange={(e) => setPetBoostPct(Number(e.target.value))}
                  className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[#9ca3af]">ATK команді %</span>
                <input
                  type="number"
                  min={0}
                  value={teamAtkPct}
                  onChange={(e) => setTeamAtkPct(Number(e.target.value))}
                  className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[#9ca3af]">Boss DMG %</span>
                <input
                  type="number"
                  min={0}
                  value={teamBossPct}
                  onChange={(e) => setTeamBossPct(Number(e.target.value))}
                  className="font-mono-num h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
                />
              </label>
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="text-[#9ca3af]">Опис пасивки / нотатка</span>
            <input
              type="text"
              value={passiveUa}
              onChange={(e) => setPassiveUa(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[#eceef2]"
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-white/[0.08] bg-[#121418] px-4 text-xs text-[#9ca3af] hover:text-[#eceef2]"
          >
            Скасувати
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#eceef2] px-4 text-xs font-medium text-[#111214] hover:bg-white"
          >
            Зберегти в мою базу
          </button>
        </div>
      </form>
    </div>
  );
}
