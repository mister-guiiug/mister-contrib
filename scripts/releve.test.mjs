import { afterEach, describe, expect, it, vi } from 'vitest';
import { collecterAzureDevops } from './adapters/azuredevops.mjs';
import { collecterGithub } from './adapters/github.mjs';
import { collecterGitlab } from './adapters/gitlab.mjs';
import { ErreurHttp, lireJson } from './http.mjs';
import { periodesDuReleve } from './periodes.mjs';
import { lireSources, relever } from './releve.mjs';

const maintenant = new Date('2026-12-23T14:00:00Z');
const periodes = periodesDuReleve(maintenant);

/** Une fausse forge : `repondre` reçoit l'URL et rend un corps ou un statut. */
function forge(repondre) {
  const appels = [];
  vi.stubGlobal('fetch', async (url, init) => {
    const u = new URL(url);
    appels.push(u);
    const r = repondre(u, init);
    return typeof r === 'number'
      ? new Response('', { status: r })
      : Response.json(r);
  });
  return appels;
}

afterEach(() => vi.unstubAllGlobals());

describe('Azure DevOps', () => {
  const depots = ['r1', 'r2', 'r3'].map(id => ({ id, project: { name: 'P' } }));
  const moi = {
    id: 'moi',
    providerDisplayName: 'Alice A',
    properties: { Account: { $value: 'alice@ex.com' } },
  };
  const reponses = u => {
    if (u.pathname.endsWith('/connectionData'))
      return { authenticatedUser: moi };
    if (u.pathname.endsWith('/git/repositories')) return { value: depots };
    if (u.pathname.endsWith('/pullrequests'))
      return {
        value: [
          {
            pullRequestId: 1,
            creationDate: '2026-02-16T10:00:00Z',
            createdBy: { id: 'moi' },
            repository: { id: 'r1' },
          },
          {
            pullRequestId: 2,
            creationDate: '2026-02-16T10:00:00Z',
            createdBy: { id: 'autre', displayName: 'Bob' },
            repository: { id: 'r2' },
          },
        ],
      };
    return null;
  };

  it('compte une PR une fois, dans son seul dépôt', async () => {
    forge(u => reponses(u) ?? { value: [] });
    const r = await collecterAzureDevops({ org: 'o', token: 't' }, periodes);
    expect(r.jours).toEqual([{ date: '2026-02-16', count: 1 }]);
    expect(r.depots).toEqual({ 2025: 0, 2026: 1, glissant: 1 });
  });

  it('compte un commit une fois, trouvé par l’adresse et par le nom, et lit toutes les pages', async () => {
    const commits = Array.from({ length: 130 }, (_, i) => ({
      commitId: `c${i}`,
      author: { date: '2026-03-01T10:00:00Z' },
    }));
    forge(u => {
      if (u.pathname.includes('/r1/commits')) {
        const skip = Number(u.searchParams.get('$skip'));
        return { value: commits.slice(skip, skip + 100) };
      }
      if (u.pathname.endsWith('/pullrequests')) return { value: [] };
      return reponses(u) ?? { value: [] };
    });
    const r = await collecterAzureDevops({ org: 'o', token: 't' }, periodes);
    expect(r.jours).toEqual([{ date: '2026-03-01', count: 130 }]);
  });

  it('passe sur un dépôt fermé au jeton', async () => {
    forge(u =>
      u.pathname.includes('/r2/') ? 404 : (reponses(u) ?? { value: [] })
    );
    const r = await collecterAzureDevops({ org: 'o', token: 't' }, periodes);
    expect(r.depots[2026]).toBe(1);
  });
});

describe('GitLab', () => {
  it('demande un jour de marge de chaque côté, et compte par période', async () => {
    const appels = forge(() => [
      { created_at: '2025-12-30T10:00:00Z', project_id: 1 },
      { created_at: '2026-01-02T10:00:00Z', project_id: 2 },
    ]);
    const r = await collecterGitlab({ token: 't' }, periodes);
    expect(appels[0].searchParams.get('after')).toBe('2024-12-31');
    expect(appels[0].searchParams.get('before')).toBe('2027-01-01');
    expect(r.depots).toEqual({ 2025: 1, 2026: 1, glissant: 2 });
  });
});

describe('GitHub', () => {
  it('demande chaque période, sans compter deux fois les jours communs', async () => {
    const depot = databaseId => ({ repository: { databaseId } });
    const appels = forge((_, init) => {
      const { from } = JSON.parse(init.body).variables;
      return {
        data: {
          viewer: {
            contributionsCollection: {
              contributionCalendar: {
                weeks: [
                  {
                    contributionDays: [
                      { date: '2025-12-30', contributionCount: 5 },
                      { date: '2026-01-02', contributionCount: 7 },
                    ],
                  },
                ],
              },
              commitContributionsByRepository: from.startsWith('2026')
                ? [depot(1)]
                : [depot(1), depot(2)],
            },
          },
        },
      };
    });
    const r = await collecterGithub({ token: 't' }, periodes);
    expect(appels).toHaveLength(3);
    expect(r.jours).toEqual([
      { date: '2025-12-30', count: 5 },
      { date: '2026-01-02', count: 7 },
    ]);
    expect(r.depots).toEqual({ 2025: 2, 2026: 1, glissant: 2 });
  });
});

describe('lireJson', () => {
  it('réessaie une panne passagère, jamais un refus', async () => {
    let n = 0;
    forge(() => (++n < 3 ? 503 : { ok: true }));
    expect(await lireJson('https://ex.test', {}, { attente: 0 })).toEqual({
      ok: true,
    });
    n = 0;
    forge(() => (++n, 403));
    await expect(
      lireJson('https://ex.test', {}, { attente: 0 })
    ).rejects.toMatchObject({ status: 403 });
    expect(n).toBe(1);
  });
});

describe('relever', () => {
  const bonne = async () => ({
    jours: [{ date: '2026-06-01', count: 2 }],
    depots: { 2026: 1, glissant: 1 },
  });
  const refusee = async () => {
    throw new ErreurHttp(403);
  };
  const bavarde = async () => {
    throw new Error('getaddrinfo ENOTFOUND forge.client-secret.fr');
  };
  const sources = ['github', 'gitlab', 'azuredevops'].map(kind => ({
    kind,
    token: 't',
  }));

  it('ne dit en public ni quelle source a échoué, ni combien il y en a', async () => {
    const journal = [];
    const out = await relever(sources, {
      maintenant,
      collecteurs: { github: bonne, gitlab: refusee, azuredevops: bavarde },
      dire: m => journal.push(m),
    });
    expect(out.partiel).toBe(true);
    expect(journal.sort()).toEqual([
      '[releve] une source en échec : jeton refusé (HTTP 403)',
      '[releve] une source en échec : lecture impossible',
    ]);
  });

  it('ne publie rien quand tout a échoué', async () => {
    await expect(
      relever([sources[1]], {
        maintenant,
        collecteurs: { gitlab: refusee },
        dire: () => {},
      })
    ).rejects.toThrow(/aucune source/);
  });

  it('une forge retirée, encore dans le secret, n’est pas en panne', () => {
    const lues = lireSources(
      JSON.stringify({
        sources: [...sources, { kind: 'bitbucket', token: 't' }],
      })
    );
    expect(lues.map(s => s.kind)).toEqual(['github', 'gitlab', 'azuredevops']);
  });
});
