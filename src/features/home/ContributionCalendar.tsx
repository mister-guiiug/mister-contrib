import { useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useI18n } from '../../i18n/index.ts';
import { grille, nomSeul, type Cellule } from './calendar.ts';
import type { Periode } from './periodes.ts';

type Props = {
  periode: Periode;
  /** Le nom de la période, pour les lecteurs d'écran. */
  libelle: string;
};

const midi = (date: string) => new Date(`${date}T12:00:00Z`);

/**
 * Calendrier type contribution graph, sur la période choisie.
 *
 * Il s'ouvre sur les jours les plus récents : au téléphone, une année ne tient
 * pas en largeur, la grille défile et les noms des jours restent en place.
 */
export function ContributionCalendar({ periode, libelle }: Props) {
  const { t, m, fmt, locale } = useI18n();
  const { semaines, mois } = useMemo(() => grille(periode), [periode]);
  const nomsDeMois = new Map(
    mois.map(({ col, date }) => [
      col,
      nomSeul(date, locale, { month: 'short' }),
    ])
  );

  // Tant qu'aucun jour n'est choisi, le dernier jour actif.
  const [choisie, setChoisie] = useState<Cellule | null>(null);
  const dernierActif = useMemo(
    () => semaines.flat().findLast(c => c && c.count > 0) ?? null,
    [semaines]
  );
  const selection = choisie ?? dernierActif;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Sur l'année en cours, le dernier jour mesuré, pas le 31 décembre.
    const mesurees = semaines.filter(s => s.some(c => c && !c.aVenir)).length;
    el.scrollLeft =
      (el.scrollWidth * mesurees) / semaines.length - el.clientWidth;
  }, [semaines]);

  const decrire = (c: Cellule) =>
    c.aVenir
      ? t('home.dayToCome', { date: fmt.date(midi(c.date)) })
      : fmt.plural(c.count, m.home.day, {
          n: fmt.number(c.count),
          date: fmt.date(midi(c.date)),
        });

  return (
    <Card
      padding={3}
      elevation="low"
      width="100%"
      className="contrib-calendar"
      data-testid="contrib-calendar"
      data-periode={periode.cle}
    >
      <Stack gap={3} width="100%">
        <div
          className="contrib-calendar__plan"
          style={{ ['--contrib-weeks' as string]: String(semaines.length) }}
        >
          <div className="contrib-calendar__jours" aria-hidden="true">
            {/* Lundi, mercredi, vendredi : une ligne sur deux suffit. */}
            {semaines[1]?.map((c, ligne) => (
              <span key={ligne} className="contrib-calendar__jour-label">
                {c && ligne % 2 === 1
                  ? nomSeul(c.date, locale, { weekday: 'short' })
                  : ''}
              </span>
            ))}
          </div>

          <div
            ref={scrollRef}
            className="contrib-calendar__scroll"
            tabIndex={0}
            role="region"
            aria-label={t('home.calendarAria', { period: libelle })}
          >
            <div className="contrib-calendar__inner">
              <div className="contrib-calendar__mois">
                {semaines.map((_, col) => (
                  <span key={col} className="contrib-calendar__mois-label">
                    {nomsDeMois.get(col)}
                  </span>
                ))}
              </div>

              <div className="contrib-calendar__semaines">
                {semaines.map((semaine, col) => (
                  <div key={col} className="contrib-calendar__semaine">
                    {semaine.map((cellule, ligne) =>
                      cellule ? (
                        <button
                          type="button"
                          key={cellule.date}
                          className="contrib-calendar__cell"
                          data-date={cellule.date}
                          data-level={cellule.niveau}
                          data-to-come={cellule.aVenir || undefined}
                          data-selected={
                            selection?.date === cellule.date || undefined
                          }
                          aria-label={decrire(cellule)}
                          aria-pressed={selection?.date === cellule.date}
                          onClick={() => setChoisie(cellule)}
                        />
                      ) : (
                        <span
                          key={ligne}
                          className="contrib-calendar__cell contrib-calendar__cell--empty"
                        />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div
          className="contrib-calendar__detail"
          role="status"
          aria-live="polite"
          data-testid="contrib-day-detail"
        >
          <Text weight="semibold" display="block">
            {selection ? decrire(selection) : t('home.dayDetailEmpty')}
          </Text>
        </div>

        <div className="contrib-calendar__pied">
          <Text type="supporting" size="sm" display="block">
            {t('home.countsAs')}
          </Text>
          <div className="contrib-calendar__legende" aria-hidden="true">
            <Text type="supporting" size="2xs">
              {t('home.less')}
            </Text>
            {[0, 1, 2, 3, 4].map(n => (
              <span key={n} className="contrib-calendar__cell" data-level={n} />
            ))}
            <Text type="supporting" size="2xs">
              {t('home.more')}
            </Text>
          </div>
        </div>
      </Stack>
    </Card>
  );
}
