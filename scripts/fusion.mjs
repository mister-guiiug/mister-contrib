/**
 * Fusionne les résultats des adapters en un instantané public anonymisé.
 * Aucune clé `kind`, URL ou détail de source ne doit sortir d'ici.
 *
 * `depots` additionne, par source, le nombre de dépôts où une intervention
 * a été mesurée sur la période — pas le catalogue accessible. Deux forges
 * distinctes restent deux comptes : on n’a pas d’identité croisée anonymisée.
 *
 * CE QUI A ÉTÉ COMPTÉ LE RESTE (ADR 0015). Chaque jour garde le plus grand des
 * deux nombres, celui du relevé et celui déjà publié : une source en panne ou
 * retirée n'efface pas ce qu'elle avait apporté. `METHODE` lève cette règle
 * quand la façon de compter change, sans quoi une erreur corrigée resterait
 * publiée pour toujours : l'augmenter à chaque correction du comptage.
 */
import { GLISSANT } from './periodes.mjs';

export const METHODE = 2;

/**
 * @typedef {{ date: string, count: number }} Jour
 * @typedef {{ annee: number, contributions: number, depots: number, jours: Jour[] }} Annee
 */

/** @param {any} donnees @param {number} annee @returns {Annee | null} */
function anneePubliee(donnees, annee) {
  if (donnees?.annee === annee) return donnees;
  return donnees?.historique?.find(a => a.annee === annee) ?? null;
}

/**
 * @param {import('./periodes.mjs').Resultat[]} resultats
 * @param {{ genere: string, periodes: import('./periodes.mjs').Periode[], precedent?: any }} opts
 */
export function fusionner(resultats, { genere, periodes, precedent = null }) {
  const lus = resultats.filter(r => !r.erreur);
  const partiel = lus.length < resultats.length;
  const comparable = precedent?.methode === METHODE;

  /** @type {Map<string, number>} */
  const parJour = new Map();
  for (const r of lus)
    for (const j of r.jours ?? [])
      if (j?.date && Number.isFinite(j.count))
        parJour.set(j.date, (parJour.get(j.date) ?? 0) + j.count);

  const depotsDe = cle =>
    lus.reduce((n, r) => n + (Number(r.depots?.[cle]) || 0), 0);

  const glissant = periodes.find(p => p.cle === GLISSANT);
  /** @type {Annee[]} */
  const annees = periodes
    .filter(p => p.cle !== GLISSANT)
    .map(({ cle }) => {
      const annee = Number(cle);
      const publiee = comparable ? anneePubliee(precedent, annee) : null;
      const total = new Map(publiee?.jours.map(j => [j.date, j.count]));
      for (const [date, count] of parJour)
        if (date.startsWith(`${cle}-`))
          total.set(date, Math.max(count, total.get(date) ?? 0));
      const jours = [...total]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));
      return {
        annee,
        contributions: jours.reduce((n, j) => n + j.count, 0),
        depots: Math.max(depotsDe(cle), publiee?.depots ?? 0),
        jours,
      };
    })
    .sort((a, b) => b.annee - a.annee);

  const [courante, ...passees] = annees;
  // Les années que ce relevé ne lit plus passent telles quelles, quelle que
  // soit la méthode : plus personne ne peut les recompter.
  const relues = new Set(annees.map(a => a.annee));
  const anciennes = [precedent, ...(precedent?.historique ?? [])].filter(
    a => Number.isInteger(a?.annee) && !relues.has(a.annee)
  );

  /** @type {Record<string, unknown>} */
  const sortie = {
    methode: METHODE,
    genere,
    ...courante,
    glissant: {
      du: glissant?.du,
      au: glissant?.au,
      // Une fenêtre glisse : son compte de dépôts peut baisser, sauf quand une
      // source manque.
      depots: Math.max(
        depotsDe(GLISSANT),
        partiel && comparable ? (precedent.glissant?.depots ?? 0) : 0
      ),
    },
    historique: [...passees, ...anciennes]
      .map(({ annee, contributions, depots, jours }) => ({
        annee,
        contributions,
        depots,
        jours: jours.filter(j => j.count > 0),
      }))
      .filter(a => a.contributions > 0)
      .sort((a, b) => b.annee - a.annee),
  };
  if (partiel) sortie.partiel = true;
  return sortie;
}

/** Refuse toute fuite de plateforme dans l'objet public. */
export function assertAnonyme(donnees) {
  const texte = JSON.stringify(donnees);
  const interdits = [
    'kind',
    'github',
    'gitlab',
    'azure',
    'bitbucket',
    'baseUrl',
    'token',
    'sources',
    'hostname',
  ];
  for (const mot of interdits) {
    if (new RegExp(`"${mot}"`, 'i').test(texte)) {
      throw new Error(`fuite dans donnees.json : clé suspecte « ${mot} »`);
    }
  }
  return donnees;
}
