import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

describe('App integration — Raid Optimizer, Mismatch Advisor & Built-in Wiki Codex', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders 4-hero squad + Pet + Pet Amulet, live Boss KPIs, and full Wiki Codex with drop sources', () => {
    render(<App />);

    // Starter squad & Pet + Amulet rendered
    expect(screen.getAllByText(/Guardian Overseer/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Soul King/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Ten-Tails/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Beast Chakra Amulet/i).length).toBeGreaterThan(0);

    // Switch to Built-in Wiki Codex tab
    fireEvent.click(screen.getByRole('button', { name: /База спорядження та героїв/i }));

    expect(screen.getAllByText(/Golden Dragon Cannon/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Arsenal Horror Raid/i).length).toBeGreaterThan(0);

    // Filter or switch sub-tab to Crests (all 14)
    fireEvent.click(screen.getByRole('button', { name: /Крести \(14\)/i }));
    expect(screen.getAllByText(/Void Monarch/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Drums of Liberation/i).length).toBeGreaterThan(0);
  });

  it('opens SlotRankerModal on clicking a gear slot and equips a higher-impact candidate', () => {
    render(<App />);

    // Click gear slot button for Palehorn Helm on Hero 1
    const helmSlotBtn = screen.getByRole('button', { name: /Palehorn Helm/i });
    fireEvent.click(helmSlotBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Підбір у слот/i)).toBeInTheDocument();

    // Equip Arsenal Horror Heart into that slot
    const equipBtn = within(dialog).getByRole('button', {
      name: /Одягнути Arsenal Horror Heart/i,
    });
    fireEvent.click(equipBtn);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Arsenal Horror Heart/i })).toBeInTheDocument();
  });

  it('displays mismatch warning when equipping unsuitable gear and replaces it in 1 click', () => {
    render(<App />);

    // Put Tank armor (Ribcage Plate) onto Soul King (DPS carry)
    const owlMaskBtn = screen.getByRole('button', { name: /Mask of the Owl Empress/i });
    fireEvent.click(owlMaskBtn);

    const dialog = screen.getByRole('dialog');
    const equipPlateBtn = within(dialog).getByRole('button', {
      name: /Одягнути Ribcage Plate/i,
    });
    fireEvent.click(equipPlateBtn);

    // Diagnostics panel flags role mismatch on Soul King and provides 1-click replacement
    expect(screen.getByText(/шмот не підходить за роллю/i)).toBeInTheDocument();
    const quickFixBtns = screen.getAllByRole('button', { name: /Замінити на/i });
    expect(quickFixBtns.length).toBeGreaterThan(0);

    fireEvent.click(quickFixBtns[0]);
    expect(screen.queryByText(/Ribcage Plate/i)).not.toBeInTheDocument();
  });

  it('allows typing multi-digit Pet rollPercent smoothly, adding Support custom gear, and filtering Codex by Rarity (Fixes #8, #9, #11)', () => {
    render(<App />);

    // Type transient "1" then "118" in Pet roll % input without immediate snap to 75
    const rollInput = screen.getByLabelText(/Рол пета у відсотках/i) as HTMLInputElement;
    fireEvent.change(rollInput, { target: { value: '1' } });
    expect(rollInput.value).toBe('1');
    fireEvent.change(rollInput, { target: { value: '118' } });
    fireEvent.blur(rollInput);
    expect(rollInput.value).toBe('118');

    // Add custom Support gear with Energy Gain
    fireEvent.click(screen.getByRole('button', { name: /Своя річ/i }));
    fireEvent.change(screen.getByPlaceholderText(/Void Reaper Scythe/i), {
      target: { value: 'Celestial Harp' },
    });
    const roleSelect = screen.getByLabelText(/Основна роль/i);
    fireEvent.change(roleSelect, { target: { value: 'Support' } });
    expect(screen.getByLabelText(/Макс Energy Gain %/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Зберегти в мою базу/i }));

    // Open Wiki Codex and filter by Rarity = Divine
    fireEvent.click(screen.getByRole('button', { name: /База спорядження та героїв/i }));
    const rarityFilter = screen.getByLabelText(/Фільтр за рідкістю/i);
    fireEvent.change(rarityFilter, { target: { value: 'Divine' } });
    expect(screen.getAllByText(/Golden Dragon Cannon/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Ribcage Arm Cannon/i)).not.toBeInTheDocument();
  });
});
