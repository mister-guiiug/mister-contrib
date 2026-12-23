import { ajouterJours, type Periode } from './periodes.ts';
import type { Jour } from './types.ts';

export type Cellule = {
  date: string;
  count: number;
  /** 0 = vide, 1–4 = intensité */
  niveau: number;
  /** Après le dernier jour mesuré : ni compté, ni à zéro. */
  aVenir: boolean;
};

/** Seuils type contribution graph : quartiles sur les jours actifs. */
export function niveauxPour(jours: Jour[]): Map<string, number> {
  const actifs = jours
    .map(j => j.count)
    .filter(c => c > 0)
    .sort((a, b) => a - b);
  const map = new Map<string, number>();
  if (actifs.length === 0) {
    for (const j of jours) map.set(j.date, 0);
    return map;
  }
  const q = (p: number) =>
    actifs[Math.min(actifs.length - 1, Math.floor(actifs.length * p))]!;
  const t1 = q(0.25);
  const t2 = q(0.5);
  const t3 = q(0.75);
  for (const j of jours) {
    let niveau = 0;
    if (j.count > 0) {
      if (j.count <= t1) niveau = 1;
      else if (j.count <= t2) niveau = 2;
      else if (j.count <= t3) niveau = 3;
      else niveau = 4;
    }
    map.set(j.date, niveau);
  }
  return map;
}

/**
 * La grille d'une période : colonnes = semaines (dimanche en tête, comme
 * GitHub), lignes = jours. `null` hors de la période, `aVenir` après le dernier
 * jour mesuré.
 */
export function grille({
  du,
  au,
  fin,
  jours,
}: Pick<Periode, 'du' | 'au' | 'fin' | 'jours'>): {
  semaines: (Cellule | null)[][];
  mois: { date: string; col: number }[];
} {
  const counts = new Map(jours.map(j => [j.date, j.count]));
  const niveaux = niveauxPour(jours);

  const semaines: (Cellule | null)[][] = [];
  let date = ajouterJours(du, -new Date(`${du}T00:00:00Z`).getUTCDay());
  while (date <= fin) {
    const semaine: (Cellule | null)[] = [];
    for (let d = 0; d < 7; d += 1) {
      semaine.push(
        date < du || date > fin
          ? null
          : {
              date,
              count: counts.get(date) ?? 0,
              niveau: niveaux.get(date) ?? 0,
              aVenir: date > au,
            }
      );
      date = ajouterJours(date, 1);
    }
    semaines.push(semaine);
  }

  const mois: { date: string; col: number }[] = [];
  semaines.forEach((semaine, col) => {
    const premier = semaine.find(c => c !== null);
    if (!premier) return;
    const dernier = mois.at(-1);
    if (dernier?.date.slice(0, 7) === premier.date.slice(0, 7)) return;
    // Une période qui commence en fin de mois : deux noms se chevaucheraient.
    if (dernier && col - dernier.col < 3) mois.pop();
    mois.push({ date: premier.date, col });
  });

  return { semaines, mois };
}

const DOW_ORDER = [0, 1, 2, 3, 4, 5, 6] as const;

/**
 * Moyenne de contributions par jour de semaine (0 = dimanche UTC).
 * Les jours à 0 comptent : un dimanche calme tire la moyenne vers le bas.
 */
export function rythmeSemaine(
  jours: Jour[]
): { dow: number; moyenne: number }[] {
  const sommes = [0, 0, 0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const j of jours) {
    const dow = new Date(`${j.date}T12:00:00Z`).getUTCDay();
    sommes[dow]! += j.count;
    counts[dow]! += 1;
  }
  return DOW_ORDER.map(dow => ({
    dow,
    moyenne: counts[dow]! > 0 ? sommes[dow]! / counts[dow]! : 0,
  }));
}

/** Jours les plus denses, triés par volume puis date. */
export function picsActivite(jours: Jour[], n = 5): Jour[] {
  return [...jours]
    .filter(j => j.count > 0)
    .sort((a, b) => b.count - a.count || b.date.localeCompare(a.date))
    .slice(0, n);
}

/**
 * Le nom d'un mois ou d'un jour, SEUL. `fmt.date` ne sait pas le rendre : elle
 * complète toujours par le jour, le mois et l'année.
 */
export function nomSeul(
  date: string,
  locale: string,
  options: { month?: 'short'; weekday?: 'short' | 'long' | 'narrow' }
): string {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`));
}
