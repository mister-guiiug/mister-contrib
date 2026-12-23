import { describe, expect, it } from 'vitest';
import {
  grille,
  niveauxPour,
  picsActivite,
  rythmeSemaine,
} from './calendar.ts';

describe('niveauxPour', () => {
  it('met 0 sur les jours vides', () => {
    const map = niveauxPour([
      { date: '2026-01-01', count: 0 },
      { date: '2026-01-02', count: 10 },
    ]);
    expect(map.get('2026-01-01')).toBe(0);
    expect(map.get('2026-01-02')).toBeGreaterThan(0);
  });
});

describe('grille', () => {
  const periode = (du: string, au: string, fin = au) => ({
    du,
    au,
    fin,
    jours: [{ date: '2026-06-15', count: 3 }],
  });

  it('ne place que des jours de la période, et marque ceux à venir', () => {
    const { semaines } = grille(
      periode('2026-01-01', '2026-12-23', '2026-12-31')
    );
    const cellules = semaines.flat().filter(c => c !== null);
    expect(cellules).toHaveLength(365);
    expect(cellules.find(c => c.date === '2026-06-15')?.count).toBe(3);
    expect(cellules.filter(c => c.aVenir)).toHaveLength(8);
    expect(semaines.every(s => s.length === 7)).toBe(true);
  });

  it('passe d’une année à l’autre, sans noms de mois qui se chevauchent', () => {
    const { semaines, mois } = grille(periode('2025-12-24', '2026-12-23'));
    expect(semaines).toHaveLength(53);
    // Décembre 2025 n'a que deux semaines : janvier prend sa place.
    expect(mois[0]!.date.slice(0, 7)).toBe('2026-01');
    expect(mois.at(-1)!.date.slice(0, 7)).toBe('2026-12');
  });
});

describe('pics / rythme', () => {
  const jours = [
    { date: '2026-01-05', count: 10 }, // lundi
    { date: '2026-01-06', count: 20 }, // mardi
    { date: '2026-01-11', count: 5 }, // dimanche
    { date: '2026-10-26', count: 100 },
  ];

  it('classe les pics', () => {
    expect(picsActivite(jours, 2).map(j => j.count)).toEqual([100, 20]);
  });

  it('moyenne par jour de semaine', () => {
    const r = rythmeSemaine(jours);
    expect(r).toHaveLength(7);
    // 2026-01-05 et 2026-10-26 sont tous deux des lundis
    expect(r[1]!.moyenne).toBe(55);
  });
});
