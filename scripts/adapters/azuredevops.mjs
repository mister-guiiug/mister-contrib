/**
 * Adapter Azure DevOps : commits + PR du titulaire du jeton uniquement —
 * jamais tous les commits de l’organisation.
 *
 * UNE PULL REQUEST SE COMPTE UNE FOIS. La liste se demande par PROJET ; elle
 * était demandée pour chaque dépôt du projet, si bien qu'une PR valait autant
 * de contributions que le projet a de dépôts, et les marquait tous « touchés ».
 * Un commit trouvé par l'adresse ET par le nom de son auteur comptait deux
 * fois : on compte des identifiants, pas des réponses.
 */
import { ErreurHttp, lireJson, parLots } from '../http.mjs';
import { compteur } from '../periodes.mjs';
import { correspondUser } from '../users.mjs';

const PAR_PAGE = 100;

/** Un dépôt désactivé ou fermé au jeton ne bloque pas le reste ; une panne, si. */
async function siAccessible(lecture) {
  try {
    await lecture();
  } catch (err) {
    if (err instanceof ErreurHttp && [401, 403, 404].includes(err.status))
      return;
    throw err;
  }
}

/**
 * @param {{ token: string, org: string }} source
 * @param {import('../periodes.mjs').Periode[]} periodes
 */
export async function collecterAzureDevops(source, periodes) {
  if (!source.org) throw new Error('organisation manquante');
  const compte = compteur(periodes);
  const auth = Buffer.from(`:${source.token}`).toString('base64');

  /** @param {string} path @param {Record<string, string>} [query] */
  const lire = (path, query = {}) => {
    const url = new URL(
      `https://dev.azure.com/${encodeURIComponent(source.org)}${path}`
    );
    url.searchParams.set('api-version', '7.1');
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
    return lireJson(url, {
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
        'User-Agent': 'mister-contrib-releve',
      },
    });
  };

  /** Toutes les pages d'une liste, l'une après l'autre. */
  async function* pages(path, query) {
    for (let skip = 0; ; skip += PAR_PAGE) {
      const { value = [] } = await lire(path, {
        ...query,
        $top: String(PAR_PAGE),
        $skip: String(skip),
      });
      yield* value;
      if (value.length < PAR_PAGE) return;
    }
  }

  const { value: depots = [] } = await lire('/_apis/git/repositories');
  const moi = (
    await lire('/_apis/connectionData', { 'api-version': '7.1-preview.1' })
  )?.authenticatedUser;
  const identites = [
    moi?.properties?.Account?.['$value'],
    moi?.providerDisplayName ?? moi?.customDisplayName,
  ]
    .map(v => String(v ?? '').trim())
    .filter(Boolean);
  if (identites.length === 0) throw new Error('titulaire du jeton introuvable');

  const vus = new Set();
  const uneFois = (id, quand, depot) => {
    // Un commit présent dans deux dépôts les touche tous les deux, et ne vaut
    // qu'une contribution.
    compte.toucher(quand, depot);
    if (vus.has(id)) return;
    vus.add(id);
    compte.ajouter(quand);
  };

  const projets = new Set();
  for (const d of depots) if (d.project?.name) projets.add(d.project.name);

  await parLots([...projets], 6, projet =>
    siAccessible(async () => {
      const chemin = `/${encodeURIComponent(projet)}/_apis/git/pullrequests`;
      for await (const pr of pages(chemin, {
        'searchCriteria.status': 'all',
        'searchCriteria.minTime': `${compte.du}T00:00:00Z`,
      })) {
        const auteur = pr.createdBy;
        const estMoi =
          (moi?.id && auteur?.id === moi.id) ||
          correspondUser(auteur?.uniqueName, identites) ||
          correspondUser(auteur?.displayName, identites);
        if (estMoi)
          uneFois(
            `pr:${pr.repository?.id}:${pr.pullRequestId}`,
            pr.creationDate,
            pr.repository?.id
          );
      }
    })
  );

  await parLots(
    depots.filter(d => d.id && d.project?.name),
    6,
    depot =>
      siAccessible(async () => {
        const chemin = `/${encodeURIComponent(depot.project.name)}/_apis/git/repositories/${depot.id}/commits`;
        for (const auteur of identites)
          for await (const c of pages(chemin, {
            'searchCriteria.fromDate': `${compte.du}T00:00:00Z`,
            'searchCriteria.toDate': `${compte.au}T23:59:59Z`,
            'searchCriteria.author': auteur,
          }))
            uneFois(
              `commit:${c.commitId}`,
              c.author?.date ?? c.committer?.date,
              depot.id
            );
      })
  );

  return compte.resultat();
}
