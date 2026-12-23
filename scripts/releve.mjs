#!/usr/bin/env node
/**
 * Relevé multi-forges → `public/donnees.json` anonymisé.
 *
 * Lit `SOURCES_JSON` (secret Actions). Chaque source a un `kind` et un `token` :
 * l’activité remontée est celle du titulaire du jeton. Les échecs d'une source
 * n'empêchent pas la publication des autres.
 *
 * LE JOURNAL D'ACTIONS EST PUBLIC, comme le dépôt : il ne dit ni quelles
 * forges sont branchées, ni combien. Le détail d'un échec ne s'affiche que hors
 * d'Actions.
 *
 * Usage local :
 *   SOURCES_JSON='{"sources":[…]}' node scripts/releve.mjs
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assertAnonyme, fusionner } from './fusion.mjs';
import { ErreurHttp } from './http.mjs';
import { periodesDuReleve } from './periodes.mjs';
import { collecterGithub } from './adapters/github.mjs';
import { collecterGitlab } from './adapters/gitlab.mjs';
import { collecterAzureDevops } from './adapters/azuredevops.mjs';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = join(racine, 'public', 'donnees.json');

const COLLECTEURS = {
  github: collecterGithub,
  gitlab: collecterGitlab,
  azuredevops: collecterAzureDevops,
};

/** Une forge qu'on ne lit plus : encore dans le secret, elle n'est pas en panne. */
const RETIREES = new Set(['bitbucket']);

export function lireSources(brut) {
  let parsed;
  try {
    parsed = JSON.parse((brut ?? '').trim() || '{"sources":[]}');
  } catch {
    throw new Error('SOURCES_JSON n’est pas du JSON valide');
  }
  const sources = Array.isArray(parsed?.sources) ? parsed.sources : [];
  return sources.filter(s => !RETIREES.has(s?.kind));
}

/** Ce qu'un échec peut dire en public : sa nature, pas son origine. */
export function motifPublic(err) {
  if (err instanceof ErreurHttp) {
    return [401, 403].includes(err.status)
      ? `jeton refusé (HTTP ${err.status})`
      : `HTTP ${err.status}`;
  }
  return 'lecture impossible';
}

/**
 * @param {any[]} sources
 * @param {{ maintenant?: Date, precedent?: any, detail?: boolean, collecteurs?: Record<string, Function>, dire?: (m: string) => void }} [opts]
 */
export async function relever(
  sources,
  {
    maintenant = new Date(),
    precedent = null,
    detail = false,
    collecteurs = COLLECTEURS,
    dire = console.error,
  } = {}
) {
  const periodes = periodesDuReleve(maintenant);
  const resultats = await Promise.all(
    sources.map(async source => {
      try {
        const collecter = collecteurs[source?.kind];
        if (!collecter) throw new Error('kind inconnu');
        if (!source.token) throw new Error('token manquant');
        return await collecter(source, periodes);
      } catch (err) {
        const precision = detail ? ` — ${source?.kind} : ${err?.message}` : '';
        dire(`[releve] une source en échec : ${motifPublic(err)}${precision}`);
        return { depots: {}, jours: [], erreur: 'échec' };
      }
    })
  );
  // Tout a échoué : ne rien publier vaut mieux qu'un vieux relevé daté
  // d'aujourd'hui, et le workflow rouge prévient.
  if (resultats.every(r => r.erreur))
    throw new Error('aucune source lue : rien n’est publié');

  return assertAnonyme(
    fusionner(resultats, {
      genere: maintenant.toISOString(),
      periodes,
      precedent,
    })
  );
}

async function main() {
  // Un fichier illisible arrête tout : le remplacer perdrait l'historique.
  const precedent = existsSync(SORTIE)
    ? JSON.parse(readFileSync(SORTIE, 'utf8'))
    : null;
  const donnees = await relever(lireSources(process.env.SOURCES_JSON), {
    precedent,
    detail: !process.env.GITHUB_ACTIONS,
  });
  writeFileSync(SORTIE, `${JSON.stringify(donnees, null, 2)}\n`, 'utf8');
  console.log(
    `[releve] ${donnees.contributions} contributions en ${donnees.annee}, ${donnees.depots} dépôts${donnees.partiel ? ' (partiel)' : ''}`
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch(err => {
    console.error(`[releve] ${err.message}`);
    process.exit(1);
  });
}
