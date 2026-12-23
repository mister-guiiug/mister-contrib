# ADR 0016 — Ni compte, ni notes, ni base

- **Statut** : accepté
- **Date** : 2026-12-23

## Contexte

L'application est née du squelette de la famille, qui apporte un exemple complet :
des notes, un compte, une base Supabase et ses droits. Mister Contrib n'a jamais
affiché ces notes ni branché de base. Le visiteur voyait pourtant « Exporter mes
notes » dans Réglages, et un onglet Compte qui annonçait qu'aucun serveur n'était
configuré.

## Décision

- L'écran Compte, les notes, l'authentification, le port de stockage et sa file
  hors ligne sont retirés, avec `supabase/`, ses trois workflows et ses variables.
- Il reste trois écrans : Accueil, Réglages (langue, thème, confidentialité) et
  À propos. `/compte` rend l'accueil.
- `@supabase/supabase-js` et `zustand` quittent les dépendances.
- Le diagnostic de configuration quitte Réglages : il ne parlait qu'à l'exploitant.

## Conséquences

- L'application n'enregistre rien de son visiteur, hors langue, thème et choix de
  mesure d'audience.
- Les ADR 0002, 0004, 0007 à 0010 et 0013 sont sans objet, et le disent.
- Des comptes un jour (que d'autres publient leur calendrier) repartiraient du
  squelette, à jour, plutôt que de ce code.

## Écarté

- **Masquer les écrans et garder le code** : il faudrait encore tenir à jour ses
  dépendances et ses migrations, pour rien.
