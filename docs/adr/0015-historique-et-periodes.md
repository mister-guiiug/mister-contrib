# ADR 0015 — Garder l'historique, montrer 12 mois glissants et l'année civile

- **Statut** : accepté
- **Date** : 2026-12-23

## Contexte

Le relevé réécrivait `public/donnees.json` avec la seule année en cours : au 1er
janvier 2027, 2026 disparaissait de la page. Trois autres défauts, mesurés le
23/12/2026 :

- deux sources refusaient leur jeton depuis le 15/11, et ce qu'elles auraient
  apporté manquait au total sans autre signe que « relevé partiel » ;
- une pull request Azure DevOps comptait autant de fois que son projet a de
  dépôts, et les marquait tous « touchés » ; un commit pouvait compter double ;
- le journal d'Actions, public, donnait le nombre de sources et le nom de celles
  en échec, ce que la page promet de taire.

## Décision

- **Deux vues** : les 365 jours qui finissent au relevé, par défaut, et une année
  civile au choix. Totaux, calendrier, rythme et pics suivent la vue.
- **Chaque relevé lit l'année en cours et la précédente**, dont les 12 mois
  glissants ont besoin. Les années plus anciennes sont reprises du fichier.
- **Un jour compté ne baisse plus** : le fichier garde le plus grand des deux
  nombres, publié ou relevé. `METHODE` (`scripts/fusion.mjs`) lève la règle quand
  la façon de compter change.
- **L'année en cours reste à la racine du fichier**, dans la même forme : la page
  d'accueil du compte la lit. `glissant` et `historique` s'y ajoutent.
- **Le journal dit la nature d'un échec, pas son origine.** Si aucune source n'est
  lisible, rien n'est publié et le workflow échoue.
- **Bitbucket n'est plus lu.** Une source `bitbucket` encore dans le secret est
  ignorée, et ne rend pas le relevé partiel.

## Conséquences

- Le total affiché change au premier relevé, sans que l'activité ait changé.
- Une contribution supprimée chez une forge reste comptée ici.
- Corriger le comptage sans augmenter `METHODE` ne ferait rien baisser.
- Le calendrier en 13 semaines du téléphone disparaît : les 12 mois s'ouvrent sur
  les plus récentes et défilent vers les plus anciennes.

## Écarté

- **Garder l'état de chaque source** pour ne reprendre que celles en panne : dans
  un dépôt public, ce fichier dirait combien il y en a et ce que chacune pèse.
- **Déduire les dépôts touchés sur 12 mois des deux années** : un dépôt actif des
  deux côtés du 1er janvier compterait deux fois.
