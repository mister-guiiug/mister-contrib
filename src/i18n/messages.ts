/**
 * Les dictionnaires de l'application, une entrée par locale et TOUTES DE MÊME
 * FORME : `createI18n` dérive le type des clés du dictionnaire de repli, et le
 * compilateur refuse ensuite `t('cle.qui.nexiste.pas')`.
 *
 * Deux locales seulement ici. En ajouter une se fait en copiant `fr` et en
 * traduisant : la forme, elle, est vérifiée à la compilation.
 *
 * CE FICHIER NE CONTIENT PAS LES LIBELLÉS DES COMPOSANTS DU SOCLE (« Fermer »,
 * « Réessayer », « Retour »…). Ils vivent dans `react/labels`, en sept langues,
 * et `I18nProvider` pose `LabelsProvider` avec la locale courante tout seul.
 * Les redéclarer ici, c'est le travail que sept apps ont fait dans huit
 * fichiers-pont d'environ quatre cents lignes, avant que le socle ne porte les
 * traductions.
 */
/**
 * PAS DE `as const` ICI, et c'est délibéré. Il figerait chaque chaîne
 * française comme son PROPRE type littéral, et le dictionnaire anglais devrait
 * alors contenir… les mêmes mots français. La forme est ce qui doit
 * correspondre, pas le contenu.
 */
const fr = {
  app: {
    name: 'Mister Contrib',
    tagline:
      'Consolide contributions et dépôts depuis plusieurs forges en un calendrier public anonymisé, sans révéler les plateformes utilisées.',
  },
  nav: {
    home: 'Accueil',
    settings: 'Réglages',
    about: 'À propos',
  },
  home: {
    title: 'Activité',
    loading: 'Chargement de l’activité',
    periodGroup: 'Période affichée',
    rolling: '12 derniers mois',
    range: 'du {from} au {to}',
    contributionsRolling: 'contributions sur 12 mois',
    contributionsLabel: 'contributions en {year}',
    reposLabel: 'dépôts touchés',
    activeDaysLabel: 'jours actifs',
    streakLabel: 'jours d’affilée au plus',
    verified: 'Vérifié {when}',
    partial: 'relevé partiel',
    countsAs: 'Issues, merge requests, pushes et commentaires.',
    less: 'Moins',
    more: 'Plus',
    calendarAria: 'Calendrier des contributions, {period}',
    day: {
      one: '{n} contribution · {date}',
      other: '{n} contributions · {date}',
    },
    dayToCome: 'À venir · {date}',
    dayDetailEmpty: 'Touchez un jour pour voir le détail',
    weekdayTitle: 'Rythme de la semaine',
    weekdayAria: 'Moyenne de contributions par jour : {list}',
    weekdayBar: '{day} : {count} en moyenne',
    peaksTitle: 'Pics {year}',
    peaksRolling: 'Pics sur 12 mois',
    peaksEmpty: 'Aucun pic à afficher pour cette période.',
  },
  settings: {
    title: 'Réglages',
    appearance: 'Apparence',
    language: 'Langue',
  },
  about: {
    title: 'À propos',
    what: 'Consolide contributions et dépôts depuis plusieurs forges en un calendrier public anonymisé, sans révéler les plateformes utilisées.',
  },
};

const en: typeof fr = {
  app: {
    name: 'Mister Contrib',
    tagline:
      'Brings contributions and repositories from several forges into one anonymised public calendar, without revealing which platforms are used.',
  },
  nav: {
    home: 'Home',
    settings: 'Settings',
    about: 'About',
  },
  home: {
    title: 'Activity',
    loading: 'Loading activity',
    periodGroup: 'Period shown',
    rolling: 'Last 12 months',
    range: 'from {from} to {to}',
    contributionsRolling: 'contributions in 12 months',
    contributionsLabel: 'contributions in {year}',
    reposLabel: 'repositories touched',
    activeDaysLabel: 'active days',
    streakLabel: 'days in a row at most',
    verified: 'Verified {when}',
    partial: 'partial snapshot',
    countsAs: 'Issues, merge requests, pushes, and comments.',
    less: 'Less',
    more: 'More',
    calendarAria: 'Contribution calendar, {period}',
    day: {
      one: '{n} contribution · {date}',
      other: '{n} contributions · {date}',
    },
    dayToCome: 'To come · {date}',
    dayDetailEmpty: 'Tap a day to see details',
    weekdayTitle: 'Weekday rhythm',
    weekdayAria: 'Average contributions per day: {list}',
    weekdayBar: '{day}: {count} on average',
    peaksTitle: 'Peaks {year}',
    peaksRolling: 'Peaks over 12 months',
    peaksEmpty: 'No peak to show for this period.',
  },
  settings: {
    title: 'Settings',
    appearance: 'Appearance',
    language: 'Language',
  },
  about: {
    title: 'About',
    what: 'Brings contributions and repositories from several forges into one anonymised public calendar, without revealing which platforms are used.',
  },
};

export const messages = { fr, en };
export type Messages = typeof fr;
