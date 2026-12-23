/**
 * Adapter GitLab.com / self-hosted : événements du titulaire du jeton
 * (issues, MR, pushes, commentaires), et les projets touchés.
 */
import { lireJson } from '../http.mjs';
import { compteur } from '../periodes.mjs';

const decaler = (date, pas) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + pas);
  return d.toISOString().slice(0, 10);
};

/**
 * @param {{ token: string, baseUrl?: string }} source
 * @param {import('../periodes.mjs').Periode[]} periodes
 */
export async function collecterGitlab(source, periodes) {
  const base = (source.baseUrl ?? 'https://gitlab.com').replace(/\/$/, '');
  const compte = compteur(periodes);

  for (let page = 1; page <= 500; page += 1) {
    const url = new URL(`${base}/api/v4/events`);
    // `after` et `before` sont exclus de la réponse : un jour de marge.
    url.searchParams.set('after', decaler(compte.du, -1));
    url.searchParams.set('before', decaler(compte.au, 1));
    url.searchParams.set('per_page', '100');
    url.searchParams.set('page', String(page));
    const evenements = await lireJson(url, {
      headers: {
        'PRIVATE-TOKEN': source.token,
        Accept: 'application/json',
        'User-Agent': 'mister-contrib-releve',
      },
    });
    if (!Array.isArray(evenements)) break;
    for (const ev of evenements) {
      compte.ajouter(ev.created_at);
      compte.toucher(ev.created_at, ev.project_id ?? ev.project?.id);
    }
    if (evenements.length < 100) break;
  }
  return compte.resultat();
}
