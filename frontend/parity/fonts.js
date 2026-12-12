const LOCAL_INTER_CSS = [400, 500, 600, 700]
  .map(
    (weight) => `
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url('http://127.0.0.1:5174/__fonts__/inter-latin-${weight}-normal.woff2') format('woff2');
}`
  )
  .join('\n');

/** Intercepts external Google Fonts requests and serves local @fontsource/inter files. */
export async function mockLocalInterFonts(page) {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/css; charset=utf-8',
      body: LOCAL_INTER_CSS,
    })
  );
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
}
