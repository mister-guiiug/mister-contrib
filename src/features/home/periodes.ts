import type { Donnees, Jour } from './types.ts';

/** Ce que la page montre : 12 mois glissants, ou une année civile. */
export type Periode = {
  /** `glissant`, ou l'année : la valeur du sélecteur. */
  cle: string;
  annee: number | null;
  du: string;
  /** Dernier jour mesuré. */
  au: string;
  /** Dernier jour de la grille : le 31 décembre d'une année en cours. */
  fin: string;
  contributions: number;
  depots: number;
  /** Tous les jours de `du` à `au`, zéros compris. */
  jours: Jour[];
};

export const GLISSANT = 'glissant';

export function ajouterJours(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Les 12 mois glissants d'abord, puis les années, la plus récente en tête. */
export function periodesDe(donnees: Donnees): Periode[] {
  const annees = [donnees, ...donnees.historique];
  const comptes = new Map(
    annees.flatMap(a => a.jours.map(j => [j.date, j.count] as const))
  );
  const remplir = (du: string, au: string): Jour[] => {
    const jours: Jour[] = [];
    for (let date = du; date <= au; date = ajouterJours(date, 1))
      jours.push({ date, count: comptes.get(date) ?? 0 });
    return jours;
  };
  // Les jours à venir ne sont pas des jours sans contribution.
  const releve = (donnees.genere ?? new Date().toISOString()).slice(0, 10);

  const civiles = annees.map((a): Periode => {
    const du = `${a.annee}-01-01`;
    const fin = `${a.annee}-12-31`;
    const au = releve < fin ? releve : fin;
    return {
      cle: String(a.annee),
      annee: a.annee,
      du,
      au,
      fin,
      contributions: a.contributions,
      depots: a.depots,
      jours: remplir(du, au),
    };
  });
  if (!donnees.glissant) return civiles;

  const { du, au, depots } = donnees.glissant;
  const jours = remplir(du, au);
  return [
    {
      cle: GLISSANT,
      annee: null,
      du,
      au,
      fin: au,
      contributions: jours.reduce((n, j) => n + j.count, 0),
      depots,
      jours,
    },
    ...civiles,
  ];
}

/** Jours avec au moins une contribution, et la plus longue suite d'affilée. */
export function regularite(jours: Jour[]): { actifs: number; serie: number } {
  let actifs = 0;
  let serie = 0;
  let enCours = 0;
  for (const j of jours) {
    enCours = j.count > 0 ? enCours + 1 : 0;
    if (j.count > 0) actifs += 1;
    serie = Math.max(serie, enCours);
  }
  return { actifs, serie };
}
