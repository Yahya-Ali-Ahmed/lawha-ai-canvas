import { expect, test, type Page } from '@playwright/test';

async function mockExternalWidgetApis(page: Page) {
  await page.route('**/geocoding-api.open-meteo.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [{ latitude: 41.0082, longitude: 28.9784, name: 'Istanbul', country: 'Turkey' }],
      }),
    });
  });

  await page.route('**/api.open-meteo.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        current: {
          temperature_2m: 14,
          apparent_temperature: 12,
          relative_humidity_2m: 68,
          wind_speed_10m: 16,
          weather_code: 1,
        },
        daily: {
          time: ['2026-12-18', '2026-12-19', '2026-12-20'],
          temperature_2m_max: [15, 16, 13],
          temperature_2m_min: [9, 10, 8],
        },
      }),
    });
  });

  await page.route('**/api.aladhan.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        data: {
          timings: {
            Fajr: '05:24',
            Sunrise: '06:48',
            Dhuhr: '12:22',
            Asr: '15:33',
            Maghrib: '17:55',
            Isha: '19:25',
          },
          date: {
            readable: '18 Dec 2026',
            hijri: {
              date: '08-07-1448',
              month: { en: 'Rajab', ar: 'رجب' },
              year: '1448',
            },
          },
        },
      }),
    });
  });

  await page.route('**/open.er-api.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        result: 'success',
        rates: { TRY: 35.12, SAR: 3.75, AED: 3.67, EUR: 0.94 },
      }),
    });
  });
}

test('Deterministic visual snapshot of fixed 4-widget canvas', async ({ page }) => {
  await mockExternalWidgetApis(page);

  await page.addInitScript(() => {
    (window as unknown as { __LAWHA_FIXED_NOW__: number }).__LAWHA_FIXED_NOW__ =
      Date.parse('2026-12-18T12:00:00Z');
    localStorage.setItem('lawha_locale_v1', 'tr');
    localStorage.setItem(
      'lawha_active_session_v1',
      JSON.stringify({
        mode: 'local',
        uid: 'local:snapshot_user',
        username: 'snapshot_user',
        displayName: 'snapshot_user',
      })
    );
    localStorage.setItem(
      'lawha_canvas_v1:local:snapshot_user',
      JSON.stringify({
        widgets: [
          {
            id: 'snap-countdown',
            type: 'countdown',
            title: 'YZM301 Final Sınavı',
            x: 0,
            y: 0,
            w: 4,
            h: 3,
            createdAt: '2026-12-18T10:00:00Z',
            updatedAt: '2026-12-18T10:00:00Z',
            props: {
              targetIso: '2027-01-15T09:00:00Z',
              startIso: '2026-12-01T09:00:00Z',
              eventLabel: 'YZM301 Final',
              showProgress: true,
            },
          },
          {
            id: 'snap-prayer',
            type: 'prayer_times',
            title: 'Mekke Namaz Vakitleri',
            x: 4,
            y: 0,
            w: 4,
            h: 3,
            createdAt: '2026-12-18T10:05:00Z',
            updatedAt: '2026-12-18T10:05:00Z',
            props: {
              city: 'Makkah',
              country: 'Saudi Arabia',
              method: 4,
              showHijri: true,
            },
          },
          {
            id: 'snap-weather',
            type: 'weather',
            title: 'İstanbul Hava Durumu',
            x: 8,
            y: 0,
            w: 4,
            h: 3,
            createdAt: '2026-12-18T10:10:00Z',
            updatedAt: '2026-12-18T10:10:00Z',
            props: {
              city: 'Istanbul',
              unit: 'C',
              showForecast: true,
            },
          },
          {
            id: 'snap-todo',
            type: 'todo',
            title: 'Günlük Görevler',
            x: 0,
            y: 3,
            w: 6,
            h: 3,
            createdAt: '2026-12-18T10:15:00Z',
            updatedAt: '2026-12-18T10:15:00Z',
            props: {
              showProgress: true,
              items: [
                { id: '1', text: 'Zod şema testlerini doğrula', done: true },
                { id: '2', text: 'Playwright ekran görüntüsü al', done: false },
                { id: '3', text: 'Vercel canlı yayını kontrol et', done: false },
              ],
            },
          },
        ],
        events: [],
      })
    );
  });

  await page.goto('/');
  await expect(page.getByTestId('widget-count')).toContainText('4 kutu');
  await expect(page.getByText('14°C')).toBeVisible();
  await expect(page.getByText('05:24')).toBeVisible();
  await expect(page).toHaveScreenshot('lawha-fixed-canvas.png');
});

test('End-to-end Z1-Z9 user journey (login, empty, create, reject, resize, edit, delete, persist, error safety)', async ({
  page,
}) => {
  await mockExternalWidgetApis(page);

  let mode: 'normal' | 'http500' | 'malformed' = 'normal';
  await page.route('**/api/intent', async (route) => {
    if (mode === 'http500') {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          errorCode: 'UPSTREAM_ERROR',
          errorMessage: 'Simulated Gemini outage',
        }),
      });
      return;
    }
    if (mode === 'malformed') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: 'not-valid-json{{{',
      });
      return;
    }

    const req = route.request().postDataJSON() as {
      prompt: string;
      selectedWidgetId?: string | null;
    };
    const p = req.prompt.toLowerCase();

    if (req.selectedWidgetId && p.includes('ilerleme')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          data: {
            op: 'update',
            target_id: req.selectedWidgetId,
            message: 'İlerleme çubuğu eklendi.',
            widget: {
              type: 'countdown',
              title: 'Final Sınavı',
              w: 4,
              h: 3,
              props: {
                targetIso: '2027-01-15T09:00:00Z',
                startIso: '2026-12-01T00:00:00Z',
                eventLabel: 'YZM301 Final',
                showProgress: true,
              },
            },
          },
          usage: {
            model: 'gemini-2.5-flash',
            promptTokens: 120,
            candidatesTokens: 64,
            totalTokens: 184,
            estimatedCostUsd: 0.000196,
            latencyMs: 310,
          },
        }),
      });
      return;
    }

    if (p.includes('geri say')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          data: {
            op: 'create',
            message: 'Final geri sayımı önerildi.',
            widget: {
              type: 'countdown',
              title: 'Final Sınavı',
              w: 4,
              h: 3,
              props: {
                targetIso: '2027-01-15T09:00:00Z',
                eventLabel: 'YZM301 Final',
                showProgress: false,
              },
            },
          },
          usage: {
            model: 'gemini-2.5-flash',
            promptTokens: 100,
            candidatesTokens: 50,
            totalTokens: 150,
            estimatedCostUsd: 0.000155,
            latencyMs: 280,
          },
        }),
      });
      return;
    }

    if (p.includes('namaz')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          data: {
            op: 'create',
            message: 'Namaz vakitleri önerildi.',
            widget: {
              type: 'prayer_times',
              title: 'Mekke Namaz Vakitleri',
              w: 4,
              h: 3,
              props: { city: 'Makkah', country: 'Saudi Arabia', method: 4, showHijri: true },
            },
          },
        }),
      });
      return;
    }

    if (p.includes('hava')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          data: {
            op: 'create',
            message: 'Hava durumu önerildi.',
            widget: {
              type: 'weather',
              title: 'İstanbul Hava Durumu',
              w: 4,
              h: 3,
              props: { city: 'Istanbul', unit: 'C', showForecast: true },
            },
          },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        data: {
          op: 'create',
          message: 'Yapılacaklar listesi önerildi.',
          widget: {
            type: 'todo',
            title: 'Bugünkü Yapılacaklarım',
            w: 4,
            h: 3,
            props: {
              showProgress: true,
              items: [{ id: '1', text: 'Raporu tamamla', done: false }],
            },
          },
        },
      }),
    });
  });

  await page.goto('/');

  // Z1: Sign in
  await page.getByTestId('login-username').fill('yahya_test');
  await page.getByTestId('login-submit').click();

  // Z2: Empty canvas on first login
  await expect(page.getByTestId('empty-canvas')).toBeVisible();
  await expect(page.getByTestId('widget-count')).toContainText('0 kutu');

  // Z3 + Z4: Propose then reject ("Hayır")
  await page.getByTestId('intent-input').fill('İstanbul hava durumu');
  await page.getByTestId('intent-submit').click();
  await expect(page.getByTestId('preview-card')).toBeVisible();
  await page.getByTestId('preview-reject').click();
  await expect(page.getByTestId('preview-card')).toBeHidden();
  await expect(page.getByTestId('widget-count')).toContainText('0 kutu');

  // Z3 + Z4: Create & accept 4 widgets
  for (const text of [
    'Final sınavıma geri sayım koy',
    'Mekke namaz vakitleri ekle',
    'İstanbul hava durumu',
    'Bugünkü yapılacaklarım',
  ]) {
    await page.getByTestId('intent-input').fill(text);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-accept').click();
  }
  await expect(page.getByTestId('widget-count')).toContainText('4 kutu');

  // Z5: Resize countdown widget
  const countdownCard = page.getByTestId('widget-card-countdown');
  const countdownId = await countdownCard.getAttribute('data-widget-id');
  expect(countdownId).toBeTruthy();
  const beforeBox = await countdownCard.boundingBox();
  await page.getByTestId(`widget-expand-${countdownId}`).click();
  const afterBox = await countdownCard.boundingBox();
  expect((afterBox?.width ?? 0) + (afterBox?.height ?? 0)).toBeGreaterThan(
    (beforeBox?.width ?? 0) + (beforeBox?.height ?? 0)
  );

  // Z6: Edit/improve countdown (add progress bar)
  await page.getByTestId(`widget-select-${countdownId}`).click();
  await page.getByTestId('intent-input').fill('ilerleme çubuğu ekle');
  await page.getByTestId('intent-submit').click();
  await page.getByTestId('preview-accept').click();
  await expect(page.getByTestId('countdown-progress')).toBeVisible();

  // Z6: Delete weather widget
  const weatherCard = page.getByTestId('widget-card-weather');
  const weatherId = await weatherCard.getAttribute('data-widget-id');
  await page.getByTestId(`widget-delete-${weatherId}`).click();
  await expect(page.getByTestId('widget-count')).toContainText('3 kutu');

  // Z7: Reload persistence & user isolation
  await page.reload();
  await expect(page.getByTestId('widget-count')).toContainText('3 kutu');
  await expect(page.getByTestId('countdown-progress')).toBeVisible();

  await page.getByTestId('logout-button').click();
  await page.getByTestId('login-username').fill('other_user');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('empty-canvas')).toBeVisible();

  await page.getByTestId('logout-button').click();
  await page.getByTestId('login-username').fill('yahya_test');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('widget-count')).toContainText('3 kutu');

  // Z9: Error safety on HTTP 500 and malformed JSON
  mode = 'http500';
  await page.getByTestId('intent-input').fill('Yeni not');
  await page.getByTestId('intent-submit').click();
  await expect(page.getByTestId('error-banner')).toContainText('UPSTREAM_ERROR');
  await expect(page.getByTestId('widget-count')).toContainText('3 kutu');

  mode = 'malformed';
  await page.getByTestId('intent-input').fill('Yeni not');
  await page.getByTestId('intent-submit').click();
  await expect(page.getByTestId('error-banner')).toBeVisible();
  await expect(page.getByTestId('widget-count')).toContainText('3 kutu');
});
