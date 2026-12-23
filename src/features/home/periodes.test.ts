import { describe, expect, it } from 'vitest';
import { periodesDe, regularite } from './periodes.ts';
import { DonneesSchema } from './types.ts';

const base = {
  genere: '2026-12-23T14:00:00.000Z',
  annee: 2026,
  contributions: 9,
  depots: 3,
  jours: [
    { date: '2026-01-02', count: 4 },
    { date: '2026-12-23', count: 5 },
    { date: '2026-12-31', count: 0 },
  ],
};
const complet = DonneesSchema.parse({
  ...base,
  glissant: { du: '2025-12-24', au: '2026-12-23', depots: 4 },
  historique: [
    {
      annee: 2025,
      contributions: 3,
      depots: 1,
      jours: [
        { date: '2025-05-01', count: 1 },
        { date: '2025-12-30', count: 2 },
      ],
    },
  ],
});

describe('periodesDe', () => {
  it('propose les 12 mois glissants, puis les années', () => {
    expect(
      periodesDe(complet).map(p => [p.cle, p.contributions, p.depots])
    ).toEqual([
      // 4 + 5 de 2026, et les 2 de fin décembre 2025.
      ['glissant', 11, 4],
      ['2026', 9, 3],
      ['2025', 3, 1],
    ]);
  });

  it('compte tous les jours mesurés, aucun à venir', () => {
    const [glissant, courante, passee] = periodesDe(complet);
    expect(glissant!.jours).toHaveLength(365);
    expect(courante!.jours.at(-1)!.date).toBe('2026-12-23');
    expect(courante!.fin).toBe('2026-12-31');
    expect(passee!.jours).toHaveLength(365);
  });

  it('lit un relevé d’avant l’historique', () => {
    expect(periodesDe(DonneesSchema.parse(base)).map(p => p.cle)).toEqual([
      '2026',
    ]);
  });
});

describe('regularite', () => {
  it('compte les jours actifs et la plus longue suite', () => {
    const jours = [1, 2, 0, 3, 4, 5, 0, 1].map((count, i) => ({
      date: `2026-01-0${i + 1}`,
      count,
    }));
    expect(regularite(jours)).toEqual({ actifs: 6, serie: 3 });
    expect(regularite([])).toEqual({ actifs: 0, serie: 0 });
  });
});
