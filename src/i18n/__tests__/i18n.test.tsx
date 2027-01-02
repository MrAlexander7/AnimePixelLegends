import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../App';

const ANY_CYRILLIC = /[А-Яа-яЁёІіЇїЄєҐґ]/;
const UKRAINIAN_ONLY = /[іїєґІЇЄҐ]/;

describe('Language Switcher (UA | EN | RU)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('switches cleanly to English (0 Cyrillic) across all 4 main views and persists in localStorage', () => {
    render(<App />);

    // Default UA
    expect(screen.getByRole('heading', { name: /Передня лінія/i })).toBeInTheDocument();

    // Switch to EN
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(window.localStorage.getItem('apl_locale_v1')).toBe('en');
    expect(screen.getByRole('heading', { name: /Front Row/i })).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(ANY_CYRILLIC);

    // Open buffs drawer in Command Center and verify 0 Cyrillic
    fireEvent.click(screen.getByRole('button', { name: /Buffs, Immunities & Mechanics/i }));
    expect(document.body.textContent ?? '').not.toMatch(ANY_CYRILLIC);

    // My Box & Auto-Build
    fireEvent.click(screen.getByRole('button', { name: /My Box & Auto-Build/i }));
    expect(screen.getByRole('heading', { name: /Auto-Build Best Team/i })).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(ANY_CYRILLIC);

    // Meta Blueprints
    fireEvent.click(screen.getByRole('button', { name: /Meta Blueprints/i }));
    expect(screen.getByRole('heading', { name: /Curated Meta Blueprints/i })).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(ANY_CYRILLIC);

    // Gear & Hero Database (including Pets tab with 29 pets)
    fireEvent.click(screen.getByRole('button', { name: /Gear & Hero Database/i }));
    expect(screen.getByRole('button', { name: /Pets \(29\)/i })).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(ANY_CYRILLIC);

    fireEvent.click(screen.getByRole('button', { name: /Pets \(29\)/i }));
    expect(screen.getByText('Glacier Serpent')).toBeInTheDocument();
    expect(screen.getByText('Frost Mammoth')).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(ANY_CYRILLIC);
  });

  it('switches cleanly to Russian (0 Ukrainian-only letters) across all 4 main views', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'RU' }));
    expect(window.localStorage.getItem('apl_locale_v1')).toBe('ru');
    expect(screen.getByRole('heading', { name: /Передняя линия/i })).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(UKRAINIAN_ONLY);

    fireEvent.click(screen.getByRole('button', { name: /Баффы, иммунитеты и механика/i }));
    expect(document.body.textContent ?? '').not.toMatch(UKRAINIAN_ONLY);

    fireEvent.click(screen.getByRole('button', { name: /Мой Бокс и Автосборка/i }));
    expect(document.body.textContent ?? '').not.toMatch(UKRAINIAN_ONLY);

    fireEvent.click(screen.getByRole('button', { name: /Готовые Мета-Шаблоны/i }));
    expect(document.body.textContent ?? '').not.toMatch(UKRAINIAN_ONLY);

    fireEvent.click(screen.getByRole('button', { name: /База снаряжения и героев/i }));
    expect(document.body.textContent ?? '').not.toMatch(UKRAINIAN_ONLY);
  });
});
