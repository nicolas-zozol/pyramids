/**
 * Scenario: a visitor of robusta.build opens the waiting list popup of Rooftop on the built site and sends an address.
 * The site is served from dist/client, built with ROBUSTA_API_ORIGIN=http://localhost:8787, the API runs on the local
 * Postgres, and the database is read here through pg, never through the code of apps/api.
 *
 * A second scenario: a subscriber leaves the list by the form of the leave page, in each Locale.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-82
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-62
 */
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';
import pg from 'pg';
import { API_PORT, DATABASE_URL } from '../playwright.config.ts';

const API = `http://localhost:${API_PORT}`;
const pool = new pg.Pool({ connectionString: DATABASE_URL });

const entries = async () =>
  (
    await pool.query(
      'SELECT email, leave_token FROM waitlist_entry ORDER BY email',
    )
  ).rows as {
    email: string;
    leave_token: string;
  }[];
const quarantine = async () =>
  (await pool.query('SELECT email, website FROM waitlist_quarantine')).rows as {
    email: string | null;
    website: string | null;
  }[];

test.beforeEach(async () => {
  await pool.query('TRUNCATE waitlist_entry, waitlist_quarantine');
});

test.afterAll(async () => {
  await pool.end();
});

async function openPopup(page: Page, path = '/') {
  await page.goto(path);
  await page.locator('a[href="#rooftop-waiting-list"]').click();
  await expect(page.locator('#rooftop-waiting-list')).toBeVisible();
  await expect(
    page.locator('#rooftop-waiting-list button[type="submit"]'),
  ).toBeEnabled();
}

const submit = (page: Page) =>
  page.locator('#rooftop-waiting-list button[type="submit"]');

// AC-JOINLIST-1
test('records the address once and shows the thanks without leaving the page', async ({
  page,
  context,
}) => {
  const hosts = new Set<string>();
  page.on('request', (request) => hosts.add(new URL(request.url()).host));
  await openPopup(page);
  await expect(page.locator('#wl-website')).toHaveValue('');

  await page.locator('#wl-email').fill('ada@example.com');
  await submit(page).click();

  await expect(page.locator('#rooftop-waiting-list-done')).toBeVisible();
  await expect(page.locator('#wl-done-title')).toBeFocused();
  expect(new URL(page.url()).hash).toBe('#rooftop-waiting-list-done');
  expect((await entries()).map((row) => row.email)).toEqual([
    'ada@example.com',
  ]);
  expect(await quarantine()).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect([...hosts].sort()).toEqual(['localhost:4173', 'localhost:8787']);
});

test('keeps one row and one thanks for a double click, and for a second send of the same address', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on(
    'request',
    (request) => request.method() === 'POST' && posts.push(request.url()),
  );
  await openPopup(page);
  await page.locator('#wl-email').fill('Ada@Example.com');

  await submit(page).dblclick();
  await expect(page.locator('#rooftop-waiting-list-done')).toBeVisible();

  expect(posts).toHaveLength(1);
  const [first] = await entries();
  await openPopup(page);
  await page.locator('#wl-email').fill('ada@example.com ');
  await submit(page).click();
  await expect(page.locator('#rooftop-waiting-list-done')).toBeVisible();
  expect(await entries()).toEqual([first]);
});

test('shows the wrong address state and sends nothing for an invalid or empty field', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on(
    'request',
    (request) => request.method() === 'POST' && posts.push(request.url()),
  );
  await openPopup(page);

  await submit(page).click();
  await expect(
    page
      .locator('#rooftop-waiting-list .sk-field.is-invalid .sk-field-error')
      .first(),
  ).toBeVisible();
  await page.locator('#wl-email').fill('name.example.com');
  await expect(page.locator('#wl-email')).not.toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await submit(page).click();

  await expect(page.locator('#wl-email')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(page.locator('#wl-email-error')).toBeVisible();
  expect(posts).toEqual([]);
  expect(await entries()).toEqual([]);
  await expect(page.locator('#rooftop-waiting-list-done')).toBeHidden();
});

test('keeps the popup, the address and a retry line when the API fails, and thanks once it answers', async ({
  page,
}) => {
  await openPopup(page);
  await page.route(`${API}/waitlists/rooftop`, (route) => route.abort());
  await page.locator('#wl-email').fill('ada@example.com');

  await submit(page).click();

  const retry = page.locator('#rooftop-waiting-list [role="status"]');
  await expect(retry).toBeVisible();
  await expect(page.locator('#wl-email')).toHaveValue('ada@example.com');
  await expect(page.locator('#rooftop-waiting-list-done')).toBeHidden();

  await page.unroute(`${API}/waitlists/rooftop`);
  await submit(page).click();
  await expect(page.locator('#rooftop-waiting-list-done')).toBeVisible();
  await expect(retry).toHaveCount(0);
  expect(await entries()).toHaveLength(1);
});

test('keeps the popup on a 5xx answer', async ({ page }) => {
  await openPopup(page);
  await page.route(`${API}/waitlists/rooftop`, (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: '{"error":"unavailable"}',
    }),
  );
  await page.locator('#wl-email').fill('ada@example.com');

  await submit(page).click();

  await expect(
    page.locator('#rooftop-waiting-list [role="status"]'),
  ).toBeVisible();
  await expect(page.locator('#rooftop-waiting-list-done')).toBeHidden();
});

// AC-JOINLIST-3, AC-JOINLIST-5
test('hides the decoy from the tab order, the screen and the page width, on desktop and at 360 px', async ({
  page,
}) => {
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await openPopup(page);

    const decoy = page.locator('#wl-website');
    const box = await decoy.boundingBox();
    expect(
      box === null || box.x + box.width <= 0,
      `decoy off screen at ${width}`,
    ).toBe(true);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.locator('#wl-email').focus();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement?.id)).not.toBe(
        'wl-website',
      );
    }
    await page.goto('/');
  }
});

test('links the privacy notice of the Locale from each popup', async ({
  page,
}) => {
  for (const [path, privacy] of [
    ['/', '/privacy'],
    ['/fr', '/fr/privacy'],
    ['/es', '/es/privacy'],
  ]) {
    await page.goto(path);
    await expect(
      page.locator(`#rooftop-waiting-list a[href="${privacy}"]`),
    ).toHaveCount(1);
  }
});

// AC-JOINLIST-2, AC-JOINLIST-6
test('answers a direct call with the decoy filled as a success, sets no cookie and quarantines it', async ({
  request,
}) => {
  const success = await request.post(`${API}/waitlists/rooftop`, {
    data: { email: 'real@example.com', website: '' },
  });
  const trap = await request.post(`${API}/waitlists/rooftop`, {
    data: { email: 'bot@example.com', website: 'https://spam.example' },
  });

  expect(trap.status()).toBe(success.status());
  expect(await trap.text()).toBe(await success.text());
  expect(trap.headers()['set-cookie']).toBeUndefined();
  expect((await entries()).map((row) => row.email)).toEqual([
    'real@example.com',
  ]);
  expect((await quarantine()).map((row) => row.email)).toEqual([
    'bot@example.com',
  ]);
});

test('refuses an origin of the list it does not hold', async ({ request }) => {
  const response = await request.post(`${API}/waitlists/rooftop`, {
    headers: { Origin: 'https://evil.example' },
    data: { email: 'bot@example.com', website: '' },
  });

  expect(response.status()).toBe(403);
  expect(await entries()).toEqual([]);
});

// AC-JOINLIST-8
test('lets a subscriber leave by his token, and gives a new token to a returning address', async ({
  page,
  request,
}) => {
  await openPopup(page);
  await page.locator('#wl-email').fill('ada@example.com');
  await submit(page).click();
  await expect(page.locator('#rooftop-waiting-list-done')).toBeVisible();
  const [old] = await entries();

  const left = await request.delete(
    `${API}/waitlists/rooftop/${old.leave_token}`,
  );
  expect(left.status()).toBe(200);
  expect(await entries()).toEqual([]);

  await openPopup(page);
  await page.locator('#wl-email').fill('ada@example.com');
  await submit(page).click();
  await expect(page.locator('#rooftop-waiting-list-done')).toBeVisible();
  const [fresh] = await entries();
  await request.delete(`${API}/waitlists/rooftop/${old.leave_token}`);
  expect((await entries()).map((row) => row.leave_token)).toEqual([
    fresh.leave_token,
  ]);
  expect(fresh.leave_token).not.toBe(old.leave_token);
});

const LEAVE_PAGES = [
  {
    path: '/leave',
    done: 'Done. If this address was on the list, it is removed.',
    retry: 'The list did not answer.',
  },
  {
    path: '/fr/leave',
    done: 'C’est fait. Si cette adresse était sur la liste, elle est retirée.',
    retry: 'La liste n’a pas répondu.',
  },
  {
    path: '/es/leave',
    done: 'Hecho. Si esta dirección estaba en la lista, se ha retirado.',
    retry: 'La lista no respondió.',
  },
];

const join = (request: APIRequestContext, email: string, website = '') =>
  request.post(`${API}/waitlists/rooftop`, { data: { email, website } });

async function openLeavePage(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('form button[type="submit"]')).toBeEnabled();
}

// AC-LEAVELIST-1, AC-LEAVELIST-2, AC-LEAVELIST-4
for (const { path, done } of LEAVE_PAGES) {
  test(`removes an address, typed in another case and with spaces, by the form of ${path}`, async ({
    page,
    context,
    request,
  }) => {
    const hosts = new Set<string>();
    page.on('request', (request) => hosts.add(new URL(request.url()).host));
    await join(request, 'Ann@Example.com');
    await join(request, 'bob@example.com');
    await openLeavePage(page, path);

    await page.locator('#leave-email').fill('  ann@example.com ');
    await page.locator('form button[type="submit"]').click();

    const confirmation = page.locator('main [role="status"]');
    await expect(confirmation).toHaveText(done);
    await expect(confirmation).toBeFocused();
    await expect(page.locator('form')).toHaveCount(0);
    expect((await entries()).map((row) => row.email)).toEqual([
      'bob@example.com',
    ]);
    expect(await context.cookies()).toEqual([]);
    expect([...hosts].sort()).toEqual(['localhost:4173', 'localhost:8787']);
  });

  test(`shows the same confirmation for an unknown address and for a removed one, at ${path}`, async ({
    page,
    request,
  }) => {
    await join(request, 'ann@example.com');
    const shown: string[] = [];

    for (const address of [
      'ann@example.com',
      'ann@example.com',
      'nobody@example.com',
    ]) {
      await openLeavePage(page, path);
      await page.locator('#leave-email').fill(address);
      await page.locator('form button[type="submit"]').click();
      const confirmation = page.locator('main [role="status"]');
      await expect(confirmation).toBeVisible();
      shown.push((await confirmation.textContent()) ?? '');
    }

    expect(shown).toEqual([done, done, done]);
    expect(await entries()).toEqual([]);
  });
}

// AC-LEAVELIST-3
test('sends nothing for an invalid or empty address of the leave page', async ({
  page,
  request,
}) => {
  await join(request, 'ann@example.com');
  const posts: string[] = [];
  page.on(
    'request',
    (sent) => sent.method() === 'POST' && posts.push(sent.url()),
  );
  await openLeavePage(page, '/leave');

  await page.locator('form button[type="submit"]').click();
  await page.locator('#leave-email').fill('name.example.com');
  await page.locator('form button[type="submit"]').click();

  await expect(page.locator('#leave-email')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(page.locator('#leave-email-error')).toBeVisible();
  expect(posts).toEqual([]);
  expect(await entries()).toHaveLength(1);
});

test('keeps the address and a retry line when the API fails, and confirms once it answers', async ({
  page,
  request,
}) => {
  await join(request, 'ann@example.com');
  await openLeavePage(page, '/leave');
  await page.route(`${API}/waitlists/rooftop/leave`, (route) => route.abort());
  await page.locator('#leave-email').fill('ann@example.com');

  await page.locator('form button[type="submit"]').click();

  const retry = page.locator('form [role="status"]');
  await expect(retry).toBeVisible();
  await expect(page.locator('#leave-email')).toHaveValue('ann@example.com');
  expect(await entries()).toHaveLength(1);

  await page.unroute(`${API}/waitlists/rooftop/leave`);
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator('main [role="status"]')).toHaveText(
    LEAVE_PAGES[0].done,
  );
  expect(await entries()).toEqual([]);
});

// AC-LEAVELIST-7
test('leaves the quarantine line of an address alone, and lets the address join again with a new token', async ({
  page,
  request,
}) => {
  await join(request, 'ann@example.com');
  await join(request, 'ann@example.com', 'https://spam.example');
  const [first] = await entries();
  await openLeavePage(page, '/leave');

  await page.locator('#leave-email').fill('ann@example.com');
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator('main [role="status"]')).toBeVisible();

  expect(await entries()).toEqual([]);
  expect((await quarantine()).map((row) => row.email)).toEqual([
    'ann@example.com',
  ]);
  await join(request, 'ann@example.com');
  const [second] = await entries();
  expect(second.leave_token).not.toBe(first.leave_token);
});

// AC-LEAVELIST-4, AC-LEAVELIST-5
test('leads from the privacy page of each Locale to the leave page of the same Locale', async ({
  page,
}) => {
  for (const [privacy, leave] of [
    ['/privacy', '/leave'],
    ['/fr/privacy', '/fr/leave'],
    ['/es/privacy', '/es/leave'],
  ]) {
    await page.goto(privacy);
    await page.locator(`main a[href="${leave}"]`).click();
    await expect(page).toHaveURL(`http://localhost:4173${leave}`);
    await expect(page.locator('#leave-email')).toBeVisible();
  }
});

test('keeps the leave page out of every index, and gives the privacy page one h1', async ({
  page,
}) => {
  await page.goto('/leave');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex, nofollow',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await page.goto('/privacy');
  await expect(page.locator('h1')).toHaveCount(1);
});
