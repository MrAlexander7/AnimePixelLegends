import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

describe('App v2.0 — Tactical Command Deck, My Roster Auto-Builder, Blueprints & Full 108-Hero Codex', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders 2x2 Front Row & Back Row formation, activates Team-Up bond, and switches modes to Elemental Rush & Arena PvP', () => {
    render(<App />);

    // 2x2 Front Row / Back Row tactical zones rendered
    expect(screen.getByRole('heading', { name: /Передня лінія/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Задня лінія/i })).toBeInTheDocument();

    // Starter squad & Pet + Amulet rendered, plus per-hero advice & DiagnosticsPanel hero filter tabs
    expect(screen.getAllByText(/Guardian Overseer/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Soul King/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Ten-Tails/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Beast Chakra Charm/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Поради для цього героя|Екіпіровка та крест цього героя вже оптимальні/i)
        .length,
    ).toBe(4);
    expect(
      screen.getByRole('tablist', { name: /Фільтр порад по героях/i }),
    ).toBeInTheDocument();

    // Switching difficulty from Abyss to Normal visibly updates Boss Armor %, Tank Safety Margin, and Boss HP kill readout
    const abyssArmorText = screen.getByText(/Броня боса:/i).textContent;
    fireEvent.click(screen.getByRole('button', { name: /^Normal$/i }));
    const normalArmorText = screen.getByText(/Броня боса:/i).textContent;
    expect(normalArmorText).not.toBe(abyssArmorText);
    expect(screen.getByText(/Запас ×/i)).toBeInTheDocument();

    // Pair Sorcerer King with Pure-White Devil -> activates "Supreme Being and Overseer" Team-Up bond!
    const slot4Select = screen.getByLabelText(/Герой слота 4/i);
    fireEvent.change(slot4Select, { target: { value: 'sorcerer-king' } });
    expect(screen.getAllByText(/Supreme Being and Overseer/i).length).toBeGreaterThan(0);

    // Switch mode tab to Elemental Rush -> flags non-Water heroes against Ifrit, hides off-element bond hints, and offers 1-click mono-team recovery
    fireEvent.click(screen.getByRole('button', { name: /Elemental Rush/i }));
    expect(screen.getAllByText(/Іфріт/i).length).toBeGreaterThan(0);
    // In Water-only Ifrit domain, off-element Dark near-miss suggestion must not appear, and ineligible element cards must not show misleading Crest slot link
    expect(screen.queryByRole('button', { name: /Додати Sorcerer King/i })).not.toBeInTheDocument();
    const monoRecoverBtn = screen.getByRole('button', {
      name: /Зібрати дозволену моно-команду/i,
    });
    fireEvent.click(monoRecoverBtn);
    expect(
      screen.queryByText(/Заблоковано слотів не тієї стихії/i),
    ).not.toBeInTheDocument();

    // Switch mode tab to Ranked Arena PvP -> displays PvP Arena Score & First Ult KPI
    fireEvent.click(screen.getByRole('button', { name: /Arena PvP/i }));
    expect(screen.getAllByText(/PvP Оцінка Арени/i).length).toBeGreaterThan(0);
  });

  it('switches to «Мій Бокс та Автозбірка» and builds optimal squad in 1 click with Ukrainian explanation and farm roadmap', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Мій Бокс та Автозбірка/i }));
    expect(screen.getByText(/Автозбір найкращої команди з ваших героїв/i)).toBeInTheDocument();

    const lbSelect = screen.getByLabelText(/Limit Break Pure-White Devil/i) as HTMLSelectElement;
    fireEvent.change(lbSelect, { target: { value: '3' } });
    expect(lbSelect.value).toBe('3');

    const buildBtn = screen.getByRole('button', {
      name: /Зібрати топ-команду під поточний режим/i,
    });
    fireEvent.click(buildBtn);

    expect(screen.getByText(/Чому автозбирач обрав цю четвірку/i)).toBeInTheDocument();
    expect(screen.getByText(/План подальшого фарму/i)).toBeInTheDocument();
  });

  it('loads a curated Blueprint in 1 click and shows all 108 heroes (incl. Masked Sovereign & Krampus) and 26 Team-Ups in Wiki Codex', () => {
    render(<App />);

    // Open Blueprints view and load Dec 26 Masks & Reapers meta squad
    fireEvent.click(screen.getByRole('button', { name: /Готові Мета-Шаблони/i }));
    const loadBpBtns = screen.getAllByRole('button', {
      name: /Завантажити шаблон у команду/i,
    });
    expect(loadBpBtns.length).toBeGreaterThanOrEqual(8);
    fireEvent.click(loadBpBtns[2]); // Dec 26 Masks & Reapers blueprint

    // Returns to Command Deck with Masked Sovereign + Mask Maker bond active
    expect(screen.getAllByText(/Masked Sovereign/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Mask and Maker/i).length).toBeGreaterThan(0);

    // Switch to Built-in Wiki Codex tab and check 108 heroes & 26 Team-Ups
    fireEvent.click(screen.getByRole('button', { name: /База спорядження та героїв/i }));
    expect(screen.getAllByText(/Golden Dragon Cannon/i).length).toBeGreaterThan(0);

    const heroesTabBtn = screen.getByRole('button', { name: /Герої \(108\)/i });
    fireEvent.click(heroesTabBtn);
    expect(screen.getAllByText(/Masked Sovereign/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Krampus/i).length).toBeGreaterThan(0);

    const teamUpsTabBtn = screen.getByRole('button', { name: /Team-Ups \(26\)/i });
    fireEvent.click(teamUpsTabBtn);
    expect(screen.getAllByText(/Siblings' Bond/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Mask and Maker/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Крести \(14\)/i }));
    expect(screen.getAllByText(/Void Monarch/i).length).toBeGreaterThan(0);
  });

  it('opens SlotRankerModal on clicking a gear slot, supports Escape dismissal, and equips a higher-impact candidate', () => {
    render(<App />);

    const helmSlotBtn = screen.getByRole('button', { name: /Palehorn Helm/i });
    fireEvent.click(helmSlotBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Підбір у слот/i)).toBeInTheDocument();

    // Pressing Escape closes modal cleanly
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Re-open and equip Arsenal Horror Heart
    fireEvent.click(screen.getByRole('button', { name: /Palehorn Helm/i }));
    const dialog2 = screen.getByRole('dialog');
    const equipBtn = within(dialog2).getByRole('button', {
      name: /Одягнути Arsenal Horror Heart/i,
    });
    fireEvent.click(equipBtn);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Arsenal Horror Heart/i })).toBeInTheDocument();
  });

  it('displays mismatch warning when equipping unsuitable gear and replaces it in 1 click', () => {
    render(<App />);

    const owlMaskBtn = screen.getByRole('button', { name: /Mask of the Owl Empress/i });
    fireEvent.click(owlMaskBtn);

    const dialog = screen.getByRole('dialog');
    const equipPlateBtn = within(dialog).getByRole('button', {
      name: /Одягнути Ribcage Plate/i,
    });
    fireEvent.click(equipPlateBtn);

    expect(screen.getByText(/шмот не підходить за роллю/i)).toBeInTheDocument();
    const quickFixBtns = screen.getAllByRole('button', { name: /Замінити на/i });
    expect(quickFixBtns.length).toBeGreaterThan(0);

    fireEvent.click(quickFixBtns[0]);
    expect(screen.queryByText(/Ribcage Plate/i)).not.toBeInTheDocument();
  });

  it('allows typing multi-digit Pet rollPercent smoothly, adding Support custom gear, and filtering Codex by Rarity', () => {
    render(<App />);

    const rollInput = screen.getByLabelText(/Рол пета у відсотках/i) as HTMLInputElement;
    fireEvent.change(rollInput, { target: { value: '1' } });
    expect(rollInput.value).toBe('1');
    fireEvent.change(rollInput, { target: { value: '118' } });
    fireEvent.blur(rollInput);
    expect(rollInput.value).toBe('118');

    fireEvent.click(screen.getByRole('button', { name: /Своя річ/i }));
    fireEvent.change(screen.getByPlaceholderText(/Void Reaper Scythe/i), {
      target: { value: 'Celestial Harp' },
    });
    const roleSelect = screen.getByLabelText(/Основна роль/i);
    fireEvent.change(roleSelect, { target: { value: 'Support' } });
    expect(screen.getByLabelText(/Макс Energy Gain %/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Зберегти в мою базу/i }));

    fireEvent.click(screen.getByRole('button', { name: /База спорядження та героїв/i }));
    const rarityFilter = screen.getByLabelText(/Фільтр за рідкістю/i);
    fireEvent.change(rarityFilter, { target: { value: 'Divine' } });
    expect(screen.getAllByText(/Golden Dragon Cannon/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Ribcage Arm Cannon/i)).not.toBeInTheDocument();
  });
});
