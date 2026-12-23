import { useEffect, useMemo, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Theme } from '@astryxdesign/core/theme';
import { AppFooter } from '@mister-guiiug/dev-pwa-config/react/app-footer';
import { ErrorBanner } from '@mister-guiiug/dev-pwa-config/react/error-banner';
import { SkeletonGroup } from '@mister-guiiug/dev-pwa-config/react/skeleton';
import { useThemeContext } from '@mister-guiiug/dev-pwa-config/react/theme-provider';
import { defaultThemeSlug, themes } from '../../astryx-themes.ts';
import { useI18n } from '../../i18n/index.ts';
import { REPO_URL } from '../../app/links.ts';
import { nomSeul, picsActivite, rythmeSemaine } from './calendar.ts';
import { ContributionCalendar } from './ContributionCalendar.tsx';
import { loadDonnees } from './loadDonnees.ts';
import { periodesDe, regularite } from './periodes.ts';
import type { Donnees } from './types.ts';

function vide(annee = new Date().getFullYear()): Donnees {
  return {
    genere: null,
    annee,
    contributions: 0,
    depots: 0,
    jours: [],
    historique: [],
  };
}

/** Un jour de la semaine, 0 = dimanche : le 4 janvier 2026 en est un. */
const jourDeSemaine = (dow: number) =>
  `2026-01-${String(4 + dow).padStart(2, '0')}`;

/**
 * Accueil public : totaux + calendrier consolidé + rythme + pics, sur les 12
 * derniers mois ou sur une année civile. Tout l'écran suit la période choisie.
 * Peint avec Astryx (thème Butter) — le reste de l’app reste sur le socle.
 * Aucune forge n’est nommée. Garde l’accroche et le pied de page famille.
 */
export function HomeScreen() {
  const { t, fmt, locale } = useI18n();
  const themeCtx = useThemeContext();
  const astryxMode =
    themeCtx?.resolved === 'dark' || themeCtx?.resolved === 'light'
      ? themeCtx.resolved
      : 'system';
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [cle, setCle] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    void loadDonnees(ac.signal)
      .then(d => {
        setDonnees(d);
        setErreur(null);
      })
      .catch(err => {
        if (ac.signal.aborted) return;
        // Hors ligne / JSON absent : on garde un calendrier vide plutôt qu'un
        // écran mort — le service worker peut servir l'app sans l'instantané.
        setErreur(err instanceof Error ? err.message : String(err));
        setDonnees(prev => prev ?? vide());
      });
    return () => ac.abort();
  }, []);

  const periodes = useMemo(
    () => (donnees ? periodesDe(donnees) : []),
    [donnees]
  );
  const periode = periodes.find(p => p.cle === cle) ?? periodes[0];
  const jours = periode?.jours;
  const rythme = useMemo(() => rythmeSemaine(jours ?? []), [jours]);
  const pics = useMemo(() => picsActivite(jours ?? [], 5), [jours]);
  const { actifs, serie } = useMemo(() => regularite(jours ?? []), [jours]);
  const maxRythme = Math.max(1, ...rythme.map(r => r.moyenne));

  const jourLong = (dow: number) =>
    t('home.weekdayBar', {
      day: nomSeul(jourDeSemaine(dow), locale, { weekday: 'long' }),
      count: fmt.number(Math.round(rythme[dow]!.moyenne)),
    });
  const annee = periode?.annee ? String(periode.annee) : null;
  const chiffres = periode
    ? [
        {
          valeur: periode.contributions,
          libelle: annee
            ? t('home.contributionsLabel', { year: annee })
            : t('home.contributionsRolling'),
        },
        {
          valeur: periode.depots,
          libelle: t('home.reposLabel'),
          testId: 'depots-total',
        },
        { valeur: actifs, libelle: t('home.activeDaysLabel') },
        { valeur: serie, libelle: t('home.streakLabel') },
      ]
    : [];

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={astryxMode}>
      <Stack gap={4} width="100%" className="contrib-home">
        <Stack gap={1}>
          <Text type="supporting" display="block">
            {t('app.tagline')}
          </Text>
          {donnees?.genere ? (
            <Text
              type="supporting"
              size="sm"
              display="block"
              data-testid="releve-frais"
            >
              {t('home.verified', { when: fmt.relative(donnees.genere) })}
              {donnees.partiel ? ` · ${t('home.partial')}` : null}
            </Text>
          ) : null}
        </Stack>

        {erreur ? <ErrorBanner message={erreur} className="mb-4" /> : null}

        {!donnees && !erreur ? (
          <SkeletonGroup label={t('home.loading')} lines={4} className="mt-2" />
        ) : null}

        {periode ? (
          <>
            {periodes.length > 1 ? (
              <div className="contrib-periodes">
                <SegmentedControl
                  value={periode.cle}
                  onChange={setCle}
                  label={t('home.periodGroup')}
                  size="sm"
                >
                  {periodes.map(p => (
                    <SegmentedControlItem
                      key={p.cle}
                      value={p.cle}
                      label={p.annee ? String(p.annee) : t('home.rolling')}
                    />
                  ))}
                </SegmentedControl>
              </div>
            ) : null}

            <Grid
              columns={{ minWidth: 120, max: 4 }}
              gap={3}
              width="100%"
              className="contrib-home__stats"
              aria-label={t('home.title')}
            >
              {chiffres.map(c => (
                <Card key={c.libelle} padding={3} elevation="low">
                  <Stack gap={1}>
                    <Text
                      size="3xl"
                      weight="bold"
                      display="block"
                      data-testid={c.testId}
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {fmt.number(c.valeur)}
                    </Text>
                    <Heading level={2}>{c.libelle}</Heading>
                  </Stack>
                </Card>
              ))}
            </Grid>

            <ContributionCalendar
              key={periode.cle}
              periode={periode}
              libelle={
                annee ??
                t('home.range', {
                  from: fmt.date(new Date(`${periode.du}T12:00:00Z`)),
                  to: fmt.date(new Date(`${periode.au}T12:00:00Z`)),
                })
              }
            />

            <Grid columns={{ minWidth: 280, max: 2 }} gap={3} width="100%">
              <Card padding={3} aria-labelledby="contrib-rythme-titre">
                <Stack gap={3}>
                  <Heading level={2} id="contrib-rythme-titre">
                    {t('home.weekdayTitle')}
                  </Heading>
                  <div
                    className="contrib-rythme"
                    role="img"
                    aria-label={t('home.weekdayAria', {
                      list: rythme.map(r => jourLong(r.dow)).join(', '),
                    })}
                  >
                    {rythme.map(r => (
                      <div key={r.dow} className="contrib-rythme__col">
                        <div
                          className="contrib-rythme__bar"
                          style={{
                            height: `${Math.max(4, Math.round((r.moyenne / maxRythme) * 72))}px`,
                          }}
                          title={jourLong(r.dow)}
                        />
                        <span className="contrib-rythme__label">
                          {nomSeul(jourDeSemaine(r.dow), locale, {
                            weekday: 'narrow',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </Stack>
              </Card>

              <Card padding={3} aria-labelledby="contrib-pics-titre">
                <Stack gap={3}>
                  <Heading level={2} id="contrib-pics-titre">
                    {annee
                      ? t('home.peaksTitle', { year: annee })
                      : t('home.peaksRolling')}
                  </Heading>
                  {pics.length === 0 ? (
                    <Text type="supporting" display="block">
                      {t('home.peaksEmpty')}
                    </Text>
                  ) : (
                    <ol className="contrib-pics m-0">
                      {pics.map(p => (
                        <li key={p.date} className="contrib-pics__item">
                          <span>
                            {fmt.date(new Date(`${p.date}T12:00:00Z`))}
                          </span>
                          <b>{fmt.number(p.count)}</b>
                        </li>
                      ))}
                    </ol>
                  )}
                </Stack>
              </Card>
            </Grid>
          </>
        ) : null}

        <AppFooter repoUrl={REPO_URL} issues className="mt-8" />
      </Stack>
    </Theme>
  );
}
