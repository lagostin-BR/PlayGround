import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';

const urlValue = process.env.CAPTURE_URL;
const outputValue = process.env.CAPTURE_DIR;
if (!urlValue || !outputValue) {
  console.error('Set CAPTURE_URL and CAPTURE_DIR.');
  process.exit(1);
}
let target;
try {
  target = new URL(urlValue);
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('URL must use HTTP or HTTPS.');
} catch (error) {
  console.error(`Invalid CAPTURE_URL: ${error.message}`);
  process.exit(1);
}

const output = resolve(outputValue);
mkdirSync(output, { recursive: true });
const runtime = join(process.env.HOME || '', '.local/share/omgithub-playwright');
let chromium;
let launchOptions;
try {
  const require = createRequire(join(runtime, 'package.json'));
  ({ chromium } = require('playwright'));
  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  launchOptions = config.browser.launchOptions;
  if (process.platform === 'linux') {
    process.env.DISPLAY ||= `:${readFileSync(join(runtime, 'display'), 'utf8').trim()}`;
  }
} catch (error) {
  console.error(`Browser setup unavailable: ${error.message}`);
  process.exit(75);
}

let browser;
let exitCode = 0;
try {
  try {
    browser = await chromium.launch({ ...launchOptions, timeout: 30000 });
  } catch (error) {
    error.exitCode = 75;
    throw error;
  }

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page;
    try {
      page = await browser.newPage({ viewport: { width, height } });
    } catch (error) {
      error.exitCode = 75;
      throw error;
    }
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    let response;
    try {
      response = await page.goto(target.href, { waitUntil: 'load', timeout: 45000 });
    } catch (error) {
      error.exitCode = 75;
      throw error;
    }
    if (!response) {
      const error = new Error(`No HTTP response while opening ${target.href}`);
      error.exitCode = 75;
      throw error;
    }
    if (!response.ok()) {
      const status = response.status();
      const error = new Error(`HTTP ${status} while opening ${target.href}`);
      error.exitCode = status >= 500 || status === 408 || status === 429 ? 75 : 1;
      throw error;
    }

    try {
      await page.locator('#menu h1').waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 });
      const rendered = await page.evaluate(() => ({
        title: document.querySelector('#menu h1')?.textContent?.trim(),
        canvas: Boolean(document.querySelector('canvas#game')),
        bodyVisible: Boolean(document.body?.getClientRects().length),
      }));
      if (rendered.title !== 'BLACKWOOD' || !rendered.canvas || !rendered.bodyVisible) {
        throw new Error(`Expected BLACKWOOD game content was not rendered (${JSON.stringify(rendered)}).`);
      }
      await page.waitForTimeout(500);
      if (pageErrors.length) throw new Error(`Browser rendering error: ${pageErrors.join('; ')}`);
    } catch (error) {
      error.exitCode = 1;
      throw error;
    }

    try {
      await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 });
    } catch (error) {
      error.exitCode = 75;
      throw error;
    } finally {
      await page.close().catch(() => {});
    }
    console.log(`Captured ${name} (${width}x${height}) from ${target.href}`);
  }
} catch (error) {
  console.error(error);
  exitCode = error.exitCode || 1;
} finally {
  if (browser) {
    try {
      await browser.close();
    } catch (error) {
      console.error(`Could not close capture browser cleanly: ${error.message}`);
      if (exitCode === 0) exitCode = 75;
    }
  }
}
process.exitCode = exitCode;
