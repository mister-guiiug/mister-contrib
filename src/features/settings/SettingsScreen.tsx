import { Card, CardHeader } from '@mister-guiiug/dev-pwa-config/react/card';
import { ConsentSection } from '@mister-guiiug/dev-pwa-config/react/consent-section';
import { PrivacyNotice } from '@mister-guiiug/dev-pwa-config/react/privacy-notice';
import { SegmentedControl } from '@mister-guiiug/dev-pwa-config/react/segmented-control';
import { ChromePrefs } from '@mister-guiiug/dev-pwa-config/react/chrome-prefs';
import { useI18n } from '../../i18n/index.ts';

/**
 * Langue, thème et confidentialité. L'application n'enregistre rien de son
 * visiteur : il n'y a ni compte ni données à exporter (ADR 0016).
 */
export function SettingsScreen() {
  const { t, locale, setLocale, locales } = useI18n();

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title={t('settings.appearance')} />
        <ChromePrefs label={t('settings.appearance')}>
          <SegmentedControl
            value={locale}
            onChange={value => setLocale(value as typeof locale)}
            ariaLabel={t('settings.language')}
            options={locales.map(code => ({
              value: code,
              label: code.toUpperCase(),
            }))}
          />
        </ChromePrefs>
      </Card>

      {/* LA MESURE D’AUDIENCE SE RETIRE ICI, EN UN CLIC, comme elle s’accepte
          au bandeau (RGPD, art. 7.3). Relevé du 29/09/2026 : dix-huit apps
          mesuraient après consentement, aucune ne permettait d’y revenir.
          Mêmes clé et chargeur que le bandeau d’`App.tsx`, titre au rang des
          `CardHeader`. Sans clé, la section ne rend rien : `empty:hidden`
          retire alors la carte restée vide. */}
      <Card className="empty:hidden">
        <PrivacyNotice
          env={import.meta.env}
          headingLevel={3}
          titleClassName="text-fluid-base font-semibold"
        />
        <ConsentSection
          posthogKey={import.meta.env.VITE_POSTHOG_KEY}
          loader={() => import('posthog-js/dist/module.slim.js')}
          headingLevel={3}
          titleClassName="text-fluid-base font-semibold"
        />
      </Card>
    </div>
  );
}
