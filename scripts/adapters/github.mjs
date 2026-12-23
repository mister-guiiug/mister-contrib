/**
 * Adapter GitHub.com / GitHub Enterprise : calendrier du titulaire du jeton
 * (`viewer`) via GraphQL `contributionsCollection`, plus les dépôts touchés.
 */
import { lireJson } from '../http.mjs';

const QUERY = `
query Contrib($from: DateTime!, $to: DateTime!) {
  viewer {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { databaseId }
      }
      issueContributionsByRepository(maxRepositories: 100) {
        repository { databaseId }
      }
      pullRequestContributionsByRepository(maxRepositories: 100) {
        repository { databaseId }
      }
      pullRequestReviewContributionsByRepository(maxRepositories: 100) {
        repository { databaseId }
      }
      repositoryContributions(first: 100) {
        nodes {
          repository { databaseId }
        }
      }
    }
  }
}
`;

/** Endpoint GraphQL : GitHub.com ou GHE (hostname exact, pas un includes). */
function graphqlEndpoint(baseUrl) {
  if (!baseUrl) return 'https://api.github.com/graphql';
  const u = new URL(baseUrl);
  if (u.hostname === 'api.github.com' || u.hostname === 'github.com') {
    return 'https://api.github.com/graphql';
  }
  let path = u.pathname.replace(/\/+$/, '');
  if (path.endsWith('/api/v3')) path = path.slice(0, -'/api/v3'.length);
  return `${u.origin}${path}/api/graphql`;
}

/** @param {unknown} coll */
function idsDepuisByRepo(coll) {
  /** @type {number[]} */
  const ids = [];
  if (!Array.isArray(coll)) return ids;
  for (const row of coll) {
    const id = row?.repository?.databaseId;
    if (typeof id === 'number') ids.push(id);
  }
  return ids;
}

/**
 * Une requête par période : le nombre de dépôts touchés n'est donné que pour
 * l'intervalle demandé (un an au plus). Les jours viennent des années civiles,
 * les 12 mois glissants y sont déjà.
 *
 * @param {{ token: string, baseUrl?: string }} source
 * @param {import('../periodes.mjs').Periode[]} periodes
 * @returns {Promise<import('../periodes.mjs').Resultat>}
 */
export async function collecterGithub(source, periodes) {
  const graphql = graphqlEndpoint(source.baseUrl);
  /** @type {Map<string, number>} */
  const parJour = new Map();
  /** @type {Record<string, number>} */
  const depots = {};

  for (const periode of periodes) {
    const body = await lireJson(graphql, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${source.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'mister-contrib-releve',
      },
      body: JSON.stringify({
        query: QUERY,
        variables: {
          from: `${periode.du}T00:00:00Z`,
          to: `${periode.au}T23:59:59Z`,
        },
      }),
    });
    if (body.errors?.length) throw new Error(body.errors[0].message);

    const collection = body.data?.viewer?.contributionsCollection;
    for (const week of collection?.contributionCalendar?.weeks ?? [])
      for (const day of week.contributionDays ?? [])
        if (day.date >= periode.du && day.date <= periode.au)
          parJour.set(day.date, day.contributionCount ?? 0);

    depots[periode.cle] = new Set([
      ...idsDepuisByRepo(collection?.commitContributionsByRepository),
      ...idsDepuisByRepo(collection?.issueContributionsByRepository),
      ...idsDepuisByRepo(collection?.pullRequestContributionsByRepository),
      ...idsDepuisByRepo(
        collection?.pullRequestReviewContributionsByRepository
      ),
      ...idsDepuisByRepo(collection?.repositoryContributions?.nodes),
    ]).size;
  }

  return {
    jours: [...parJour].map(([date, count]) => ({ date, count })),
    depots,
  };
}
