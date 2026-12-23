# mister-contrib

Consolide contributions et dépôts depuis plusieurs forges en un calendrier
public anonymisé, sans révéler les plateformes utilisées.

**→ https://mister-guiiug.github.io/mister-contrib/**

Application PWA de la famille `miss-*` / `mister-*`, née du squelette
[`pwa-starter-kit`](https://github.com/mister-guiiug/pwa-starter-kit) et bâtie
sur [`@mister-guiiug/dev-pwa-config`](https://github.com/mister-guiiug/dev-pwa-config).

## Ce que la page montre

Sur les **12 derniers mois**, ou sur une **année civile** au choix :

- le nombre de **contributions** (mêmes familles d’événements que les graphes
  GitHub / GitLab : issues, merge/pull requests, pushes, commentaires) ;
- le nombre de **dépôts touchés** (où une intervention a été mesurée) ;
- les **jours actifs** et la plus longue suite de jours actifs ;
- un **calendrier** (grille 7 × semaines) consolidé, le rythme de la semaine et
  les jours les plus denses.

Elle **ne montre pas** quelles forges sont branchées, ni combien, ni aucune
URL de plateforme.

## Relevé

Le workflow [`.github/workflows/releve.yml`](.github/workflows/releve.yml) lit
le secret `SOURCES_JSON`, interroge chaque source, fusionne par jour, et
écrit `public/donnees.json` (anonymisé). Un commit sur `main` republie Pages.

Chaque relevé lit l’année en cours et la précédente. Les années plus anciennes
restent dans le fichier, et un jour compté ne baisse plus : une source en panne
ou retirée n’efface rien ([ADR 0015](./docs/adr/0015-historique-et-periodes.md)).

Le journal du workflow est public. Il dit qu’une source a échoué et pourquoi
(« jeton refusé »), jamais laquelle : pour le savoir, lancer le relevé en local.

### Secret `SOURCES_JSON`

À poser sur le dépôt (Settings → Secrets), jamais dans le code :

```json
{
  "sources": [
    { "kind": "github", "token": "ghp_…" },
    { "kind": "github", "baseUrl": "https://ghe.exemple", "token": "…" },
    { "kind": "gitlab", "baseUrl": "https://gitlab.com", "token": "…" },
    { "kind": "azuredevops", "org": "mon-org", "token": "…" }
  ]
}
```

`kind` acceptés : `github`, `gitlab`, `azuredevops`. On peut répéter un `kind` (plusieurs instances / plusieurs PAT).

Chaque PAT ne remonte que l’activité de **son titulaire** (jamais toute une
organisation). Plusieurs comptes → plusieurs sources, chacune avec
son jeton. Aucun login ne sort dans `donnees.json`.

Localement :

```bash
SOURCES_JSON='{"sources":[…]}' node scripts/releve.mjs
```

Les dépôts touchés sont **additionnés** entre sources (pas de déduplication
cross-forge : trop de fuite d’identité).

## Démarrer

```bash
npm install
npm run dev
```

L'installation lit le socle sur GitHub Packages : exporter `NODE_AUTH_TOKEN`
(un jeton avec `read:packages`) avant `npm install`.

## Vérifier

```bash
npm test
npm run build
```

## Licence

MIT — voir [LICENSE](./LICENSE).
