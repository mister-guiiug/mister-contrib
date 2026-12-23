/**
 * Lire du JSON chez une forge : trois essais sur ce qui passe tout seul
 * (coupure réseau, 429, 5xx), aucun sur un refus (401, 403, 404).
 *
 * L'erreur porte `status` et rien d'autre : ni URL, ni nom de forge. Elle finit
 * dans un journal d'Actions, public comme le dépôt.
 */

const pause = ms => new Promise(r => setTimeout(r, ms));

export class ErreurHttp extends Error {
  /** @param {number} status */
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

const passager = status => status === 429 || status >= 500;

/**
 * @param {string | URL} url
 * @param {RequestInit} [init]
 * @param {{ essais?: number, attente?: number }} [opts]
 */
export async function lireJson(
  url,
  init = {},
  { essais = 3, attente = 2000 } = {}
) {
  for (let essai = 1; ; essai += 1) {
    let erreur;
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(60_000),
      });
      if (res.ok) return await res.json();
      erreur = new ErreurHttp(res.status);
      if (!passager(res.status)) throw erreur;
    } catch (err) {
      if (err instanceof ErreurHttp && !passager(err.status)) throw err;
      erreur = err;
    }
    if (essai >= essais) throw erreur;
    await pause(attente * essai);
  }
}

/**
 * Applique `tache` à chaque élément, `limite` à la fois.
 *
 * @template T
 * @param {T[]} elements
 * @param {number} limite
 * @param {(e: T) => Promise<void>} tache
 */
export async function parLots(elements, limite, tache) {
  const file = [...elements];
  await Promise.all(
    Array.from({ length: Math.min(limite, file.length) }, async () => {
      while (file.length) await tache(/** @type {T} */ (file.shift()));
    })
  );
}
