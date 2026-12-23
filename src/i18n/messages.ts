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
    account: 'Compte',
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
    sync: {
      refused: {
        one: '{count} écriture refusée par la base : {error}',
        other: '{count} écritures refusées par la base : {error}',
      },
      retry: 'Réessayer',
    },
    stale:
      'Réseau indisponible : voici la copie enregistrée {when}. Les notes ont pu changer depuis.',
  },
  settings: {
    title: 'Réglages',
    appearance: 'Apparence',
    language: 'Langue',
    data: 'Données',
    export: 'Exporter mes notes',
    import: 'Importer mes notes',
    importConfirm: 'Remplacer les notes actuelles ?',
    importBody:
      'Le fichier remplacera tout ce qui est sur cet appareil. Exportez d’abord si vous voulez garder l’état actuel.',
    imported: {
      one: '{count} note importée.',
      other: '{count} notes importées.',
    },
    importFailed: 'Fichier refusé : {error}',
    reset: 'Tout effacer',
    resetConfirm: 'Effacer toutes les notes ?',
    resetBody: 'Cette action est définitive.',
    backend: 'Source de données',
    backendLocal: 'Cet appareil seulement',
  },
  account: {
    title: 'Compte',
    localMode: 'Mode local',
    localModeBody:
      "Aucun backend n'est configuré : tout reste sur cet appareil. L'écran est là quand même — un écran masqué par une condition finit par diverger de celui qui s'affiche.",
    signOut: 'Se déconnecter',
    admin: 'Administration',
    linkIntro:
      'Un lien à usage unique arrive dans votre boîte : aucun mot de passe à retenir, ni à voler.',
    linkSentTitle: 'Lien envoyé',
    linkSentBody:
      "Un lien vient d'être envoyé à {email}. Ouvrez-le depuis cet appareil : il vous ramènera ici, connecté·e. Il n'est valable qu'une fois.",
    linkAgain: 'Recevoir un autre lien',
    usePassword: 'Se connecter avec un mot de passe',
    useLink: 'Recevoir un lien plutôt',
    danger: {
      title: 'Zone dangereuse',
      body: 'Supprimer votre compte efface vos notes, votre profil et le compte lui-même. Rien n’est conservé, et cette action ne s’annule pas.',
      action: 'Supprimer mon compte',
      confirmLabel: 'Retapez votre adresse pour confirmer',
      confirmHint: 'L’adresse du compte est {email}.',
      confirm: 'Supprimer définitivement',
      cancel: 'Annuler',
      mismatch: 'L’adresse saisie ne correspond pas : rien n’a été supprimé.',
      failed: 'La suppression a échoué : {error}',
    },
  },

  about: {
    title: 'À propos',
    what: 'Consolide contributions et dépôts depuis plusieurs forges en un calendrier public anonymisé, sans révéler les plateformes utilisées.',
  },
};

const en: typeof fr = {
  app: {
    name: 'Mister Contrib',
    // TODO traduire : create-lg-pwa-app a recopié ici la description française.
    tagline:
      'Consolide contributions et dépôts depuis plusieurs forges en un calendrier public anonymisé, sans révéler les plateformes utilisées.',
  },
  nav: {
    home: 'Home',
    settings: 'Settings',
    account: 'Account',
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
    sync: {
      refused: {
        one: '{count} write refused by the database: {error}',
        other: '{count} writes refused by the database: {error}',
      },
      retry: 'Retry',
    },
    stale:
      'Network unavailable: this is the copy saved {when}. Notes may have changed since.',
  },
  settings: {
    title: 'Settings',
    appearance: 'Appearance',
    language: 'Language',
    data: 'Data',
    export: 'Export my notes',
    import: 'Import my notes',
    importConfirm: 'Replace the current notes?',
    importBody:
      'The file will replace everything on this device. Export first if you want to keep the current state.',
    imported: {
      one: '{count} note imported.',
      other: '{count} notes imported.',
    },
    importFailed: 'File rejected: {error}',
    reset: 'Erase everything',
    resetConfirm: 'Erase all notes?',
    resetBody: 'This cannot be undone.',
    backend: 'Data source',
    backendLocal: 'This device only',
  },
  account: {
    title: 'Account',
    localMode: 'Local mode',
    localModeBody:
      'No backend is configured: everything stays on this device. The screen is still here — a screen hidden behind a condition drifts away from the one that shows.',
    signOut: 'Sign out',
    admin: 'Admin',
    linkIntro:
      'A one-time link lands in your inbox: no password to remember, none to steal.',
    linkSentTitle: 'Link sent',
    linkSentBody:
      'A link was just sent to {email}. Open it from this device: it brings you back here, signed in. It only works once.',
    linkAgain: 'Send another link',
    usePassword: 'Sign in with a password',
    useLink: 'Send me a link instead',
    danger: {
      title: 'Danger zone',
      body: 'Deleting your account erases your notes, your profile and the account itself. Nothing is kept, and this cannot be undone.',
      action: 'Delete my account',
      confirmLabel: 'Type your address again to confirm',
      confirmHint: 'The account address is {email}.',
      confirm: 'Delete permanently',
      cancel: 'Cancel',
      mismatch: 'The address does not match: nothing was deleted.',
      failed: 'Deletion failed: {error}',
    },
  },

  about: {
    title: 'About',
    // TODO traduire : create-lg-pwa-app a recopié ici la description française.
    what: 'Consolide contributions et dépôts depuis plusieurs forges en un calendrier public anonymisé, sans révéler les plateformes utilisées.',
  },
};

export const messages = { fr, en };
export type Messages = typeof fr;
