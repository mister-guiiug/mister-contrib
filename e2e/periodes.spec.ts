import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expectNoA11yViolations } from '@mister-guiiug/dev-pwa-config/playwright-a11y';

/**
 * Les deux vues de l'accueil, sur des données fixes : le relevé du dépôt change
 * chaque jour. Le service worker est bloqué, il servirait le vrai fichier.
 */
test.use({ serviceWorkers: 'block' });

const DONNEES = {
  methode: 2,
  genere: '2026-12-23T14:00:00.000Z',
  annee: 2026,
  contributions: 1240,
  depots: 40,
  jours: [
    { date: '2026-02-01', count: 1 },
    { date: '2026-12-21', count: 39 },
    { date: '2026-12-22', count: 1200 },
  ],
  glissant: { du: '2025-12-24', au: '2026-12-23', depots: 41 },
  historique: [
    {
      annee: 2025,
      contributions: 12,
      depots: 3,
      jours: [
        { date: '2025-03-04', count: 5 },
        { date: '2025-12-30', count: 7 },
      ],
    },
  ],
};

async function ouvrir(page: Page) {
  await page.route('**/donnees.json', r => r.fulfill({ json: DONNEES }));
  await page.goto('/');
  await expect(page.getByTestId('contrib-calendar')).toBeVisible();
}

const jour = (page: Page, date: string) =>
  page.locator(`[data-testid="contrib-calendar"] [data-date="${date}"]`);

test('@critical 12 mois glissants, puis une année civile', async ({ page }) => {
  await ouvrir(page);
  const chiffres = page.locator('.contrib-home__stats');
  const vue = (name: string) => page.getByRole('radio', { name });

  await expect(vue('12 derniers mois')).toBeChecked();
  await expect(chiffres).toContainText(/1\s247\s*contributions sur 12 mois/);
  await expect(page.getByTestId('depots-total')).toHaveText('41');
  await expect(jour(page, '2025-12-30')).toHaveCount(1);
  await expect(jour(page, '2025-03-04')).toHaveCount(0);
  // Des noms seuls : « févr. », pas « 1 févr. 2026 ».
  await expect(page.locator('.contrib-calendar__mois')).toHaveText(
    /^janv\.févr\.marsavr\.maijuinjuil\.aoûtsept\.oct\.nov\.déc\.$/
  );
  await expect(page.locator('.contrib-calendar__jours')).toHaveText(
    'lun.mer.ven.'
  );
  await expect(page.locator('.contrib-rythme')).toHaveText('DLMMJVS');
  // Ouvert sur les jours récents, même quand la grille défile.
  await expect(jour(page, '2026-12-22')).toBeInViewport();

  await vue('2025').click();
  await expect(chiffres).toContainText(/12\s*contributions en 2025/);
  await expect(page.getByTestId('contrib-day-detail')).toHaveText(
    /7 contributions · 30 déc\. 2025/
  );
  await expect(page.getByRole('heading', { name: 'Pics 2025' })).toBeVisible();

  await vue('2026').click();
  await jour(page, '2026-02-01').click();
  await expect(page.getByTestId('contrib-day-detail')).toHaveText(
    /1 contribution · 1 févr\. 2026/
  );
});

test('@critical en anglais, aucun mois ni jour en français', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('dwc_locale', 'en'));
  await ouvrir(page);
  const calendrier = page.getByTestId('contrib-calendar');
  await expect(calendrier).toContainText('Mon');
  await expect(calendrier).toContainText('Feb');
  await expect(calendrier).not.toContainText(/lun|févr|août|déc/i);
  await expect(page.getByTestId('releve-frais')).toContainText('Verified');
  await expect(page.getByTestId('releve-frais')).not.toContainText('il y a');
});

for (const theme of ['light', 'dark'])
  test(`@a11y le choix de la période, thème ${theme}`, async ({ page }) => {
    await page.addInitScript(t => localStorage.setItem('dwc_theme', t), theme);
    await ouvrir(page);
    await expectNoA11yViolations(page, AxeBuilder, expect);
  });
