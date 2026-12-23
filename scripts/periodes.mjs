/**
 * Les périodes d'un relevé : l'année civile en cours, la précédente, et les
 * 365 jours qui finissent aujourd'hui. Les 12 mois glissants débordent toujours
 * sur l'année d'avant : elle est donc relue à chaque fois.
 *
 * @typedef {{ cle: string, du: string, au: string }} Periode
 * @typedef {{ jours: { date: string, count: number }[], depots: Record<string, number>, erreur?: string }} Resultat
 */

export const GLISSANT = 'glissant';

const iso = d => d.toISOString().slice(0, 10);

/** @param {Date} [maintenant] @returns {Periode[]} */
export function periodesDuReleve(maintenant = new Date()) {
  const annee = maintenant.getUTCFullYear();
  const debut = new Date(maintenant);
  debut.setUTCDate(debut.getUTCDate() - 364);
  return [
    {
      cle: String(annee - 1),
      du: `${annee - 1}-01-01`,
      au: `${annee - 1}-12-31`,
    },
    { cle: String(annee), du: `${annee}-01-01`, au: `${annee}-12-31` },
    { cle: GLISSANT, du: iso(debut), au: iso(maintenant) },
  ];
}

/**
 * Compte les interventions au fil de la lecture d'une source, puis répond pour
 * chaque période. Le nombre de dépôts touchés ne se déduit pas d'une période à
 * l'autre : il faut savoir QUEL dépôt a bougé QUEL jour, et cela ne sort pas
 * d'ici.
 *
 * @param {Periode[]} periodes
 */
export function compteur(periodes) {
  const du = periodes.map(p => p.du).sort()[0] ?? '';
  const au =
    periodes
      .map(p => p.au)
      .sort()
      .at(-1) ?? '';
  /** @type {Map<string, number>} */
  const parJour = new Map();
  /** @type {Map<string, Set<string>>} */
  const depotsParJour = new Map();
  const jourDe = quand => {
    const date = String(quand ?? '').slice(0, 10);
    const lisible = /^\d{4}-\d{2}-\d{2}$/.test(date);
    return lisible && date >= du && date <= au ? date : null;
  };
  return {
    du,
    au,
    /** Une contribution de plus ce jour-là. @param {unknown} quand */
    ajouter(quand) {
      const date = jourDe(quand);
      if (date) parJour.set(date, (parJour.get(date) ?? 0) + 1);
    },
    /** Ce dépôt a bougé ce jour-là. @param {unknown} quand @param {unknown} depot */
    toucher(quand, depot) {
      const date = jourDe(quand);
      if (!date || depot == null) return;
      const depots = depotsParJour.get(date) ?? new Set();
      depots.add(String(depot));
      depotsParJour.set(date, depots);
    },
    /** @returns {Resultat} */
    resultat() {
      const jours = [...parJour]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));
      const depots = Object.fromEntries(
        periodes.map(p => {
          const touches = new Set();
          for (const [date, ids] of depotsParJour)
            if (date >= p.du && date <= p.au)
              for (const id of ids) touches.add(id);
          return [p.cle, touches.size];
        })
      );
      return { jours, depots };
    },
  };
}
