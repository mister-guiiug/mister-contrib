import { describe, expect, it } from 'vitest';
import { assertAnonyme, fusionner, METHODE } from './fusion.mjs';
import { compteur, periodesDuReleve } from './periodes.mjs';

const LE_23 = new Date('2026-12-23T14:00:00Z');
const periodes = periodesDuReleve(LE_23);
const source = (jours, depots = {}) => ({
  jours: Object.entries(jours).map(([date, count]) => ({ date, count })),
  depots,
});
const fusion = (resultats, precedent, p = periodes) =>
  fusionner(resultats, { genere: 't', periodes: p, precedent });
const enPanne = { jours: [], depots: {}, erreur: 'échec' };

describe('periodesDuReleve', () => {
  it('couvre deux années civiles et 365 jours qui finissent aujourd’hui', () => {
    expect(periodes).toEqual([
      { cle: '2025', du: '2025-01-01', au: '2025-12-31' },
      { cle: '2026', du: '2026-01-01', au: '2026-12-31' },
      { cle: 'glissant', du: '2025-12-24', au: '2026-12-23' },
    ]);
  });
});

describe('compteur', () => {
  it('compte les dépôts touchés par période, sans doublon', () => {
    const c = compteur(periodes);
    for (const [date, depot] of [
      ['2025-03-01', 'a'],
      ['2025-12-30', 'b'],
      ['2026-02-01', 'b'],
      ['2026-02-01', 'c'],
      ['2024-12-31', 'hors période'],
      ['2027-01-01', 'hors période'],
    ]) {
      c.ajouter(date);
      c.toucher(date, depot);
    }
    const r = c.resultat();
    expect(r.depots).toEqual({ 2025: 2, 2026: 2, glissant: 2 });
    expect(r.jours).toEqual([
      { date: '2025-03-01', count: 1 },
      { date: '2025-12-30', count: 1 },
      { date: '2026-02-01', count: 2 },
    ]);
  });
});

describe('fusionner', () => {
  it('somme les sources et sépare les années, sans rien nommer', () => {
    const out = fusion([
      source(
        { '2025-12-30': 4, '2026-01-01': 2, '2026-01-02': 0 },
        { 2025: 1, 2026: 10, glissant: 11 }
      ),
      source({ '2026-01-01': 3 }, { 2026: 5, glissant: 5 }),
    ]);
    expect(out).toEqual({
      methode: METHODE,
      genere: 't',
      annee: 2026,
      contributions: 5,
      depots: 15,
      jours: [
        { date: '2026-01-01', count: 5 },
        { date: '2026-01-02', count: 0 },
      ],
      glissant: { du: '2025-12-24', au: '2026-12-23', depots: 16 },
      historique: [
        {
          annee: 2025,
          contributions: 4,
          depots: 1,
          jours: [{ date: '2025-12-30', count: 4 }],
        },
      ],
    });
  });

  it('garde ce qu’une source en panne avait apporté, et le dit partiel', () => {
    const avant = fusion([
      source({ '2026-06-01': 4 }, { 2026: 1, glissant: 1 }),
      source({ '2026-06-01': 6, '2026-06-02': 1 }, { 2026: 2, glissant: 2 }),
    ]);
    const out = fusion(
      [source({ '2026-06-01': 5 }, { 2026: 1, glissant: 1 }), enPanne],
      avant
    );
    expect(out.partiel).toBe(true);
    expect(out.contributions).toBe(11);
    expect(out.depots).toBe(3);
    expect(out.glissant.depots).toBe(3);
  });

  it('ne garde rien d’un relevé compté autrement', () => {
    const avant = {
      annee: 2026,
      contributions: 886,
      depots: 134,
      jours: [{ date: '2026-02-16', count: 886 }],
    };
    const out = fusion([source({ '2026-02-16': 3 }, { 2026: 1 })], avant);
    expect(out.contributions).toBe(3);
    expect(out.depots).toBe(1);
  });

  it('le 1er janvier, l’année finie passe dans l’historique', () => {
    const avant = fusion([
      source({ '2025-05-01': 7, '2026-06-01': 4 }, { 2025: 1, 2026: 3 }),
    ]);
    const janvier = periodesDuReleve(new Date('2027-01-01T08:00:00Z'));
    const out = fusion(
      [source({ '2026-06-01': 4, '2027-01-01': 1 }, { 2026: 3, 2027: 1 })],
      avant,
      janvier
    );
    expect(out.annee).toBe(2027);
    expect(out.contributions).toBe(1);
    expect(out.historique.map(a => [a.annee, a.contributions])).toEqual([
      [2026, 4],
      // Hors du relevé : reprise telle quelle.
      [2025, 7],
    ]);
  });
});

describe('assertAnonyme', () => {
  it('refuse une clé kind', () => {
    expect(() => assertAnonyme({ kind: 'github', jours: [] })).toThrow(/kind/);
  });

  it('accepte un instantané propre', () => {
    expect(assertAnonyme(fusion([source({})]))).toMatchObject({ annee: 2026 });
  });
});
