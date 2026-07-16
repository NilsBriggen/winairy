const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const PORT = 8766; // Different port from main test runner
const TESTS_DIR = __dirname;
const ROOT_DIR = path.dirname(TESTS_DIR);
const RUNS = process.env.FLAKY_RUNS ? parseInt(process.env.FLAKY_RUNS, 10) : 10;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  let filePath = path.join(ROOT_DIR, decodeURIComponent(req.url.split('?')[0]));
  if (filePath === ROOT_DIR || filePath === ROOT_DIR + '/') {
    filePath = path.join(TESTS_DIR, 'debug-flaky.html');
  }
  if (req.url === '/' || req.url === '/tests' || req.url === '/tests/') {
    filePath = path.join(TESTS_DIR, 'debug-flaky.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found: ' + req.url);
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

async function runOnce(browser, runIndex) {
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => {
    const text = msg.text();
    logs.push(text);
    console.log(`[RUN ${runIndex}]`, text);
  });
  page.on('pageerror', err => {
    const text = 'PAGEERROR: ' + err.message;
    logs.push(text);
    console.log(`[RUN ${runIndex}]`, text);
  });

  await page.goto(`http://localhost:${PORT}/tests/debug-flaky.html`);

  // Inject a reliable completion detector
  await page.evaluate(() => {
    window.__qunitDone = false;
    QUnit.on('runEnd', function() { window.__qunitDone = true; });
  });

  await page.waitForFunction(() => window.__qunitDone === true, { timeout: 120000 });

  const resultsText = await page.evaluate(() => {
    const el = document.getElementById('qunit-testresult');
    return el ? el.innerText : 'No results found';
  });
  console.log('[RAW QUNIT RESULT]');
  console.log(resultsText);
  console.log('[END RAW]');

  const failedTests = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.fail')).map(el => {
      const name = el.querySelector('.test-name');
      const message = el.querySelector('.test-message');
      return {
        name: name ? name.textContent : 'unknown',
        message: message ? message.textContent : ''
      };
    });
  });

  // Check for aborted tests (tests that timed out show as "Abort" in QUnit results)
  const abortedMatch = resultsText.match(/(\d+)\s*\/\s*(\d+)\s*tests?\s*completed/);
  const completed = abortedMatch ? parseInt(abortedMatch[1], 10) : 0;
  const total = abortedMatch ? parseInt(abortedMatch[2], 10) : 0;
  const aborted = total - completed;

  await page.close();

  return {
    runIndex,
    resultsText,
    completed,
    total,
    aborted,
    failed: failedTests.length,
    failedTests,
    logs
  };
}

async function main() {
  server.listen(PORT);
  console.log(`Flaky test server at http://localhost:${PORT}/tests/debug-flaky.html`);
  console.log(`Running ${RUNS} iterations...\n`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const results = [];
  for (let i = 1; i <= RUNS; i++) {
    console.log(`\n══════════════ RUN ${i} / ${RUNS} ══════════════`);
    try {
      const result = await runOnce(browser, i);
      results.push(result);
      console.log(`\nResult: ${result.completed}/${result.total} completed, ${result.aborted} aborted, ${result.failed} failed`);
      if (result.aborted > 0) {
        console.log('ABORTED — see logs above for which test hung');
      }
    } catch (e) {
      console.error(`RUN ${i} CRASHED:`, e.message);
      results.push({ runIndex: i, crashed: true, error: e.message });
    }
  }

  await browser.close();
  server.close();

  // Summary
  console.log('\n══════════════════════════════════════════════════════════════');
  console.log('  FLAKY TEST SUMMARY');
  console.log('══════════════════════════════════════════════════════════════');

  const passedRuns = results.filter(r => !r.crashed && r.aborted === 0 && r.failed === 0).length;
  const abortedRuns = results.filter(r => !r.crashed && r.aborted > 0).length;
  const failedRuns = results.filter(r => !r.crashed && r.failed > 0).length;
  const crashedRuns = results.filter(r => r.crashed).length;

  console.log(`Total runs: ${RUNS}`);
  console.log(`  Clean pass:  ${passedRuns}`);
  console.log(`  Aborted:     ${abortedRuns}`);
  console.log(`  Failed:      ${failedRuns}`);
  console.log(`  Crashed:     ${crashedRuns}`);

  if (abortedRuns > 0) {
    console.log('\nAbort details by run:');
    results.filter(r => r.aborted > 0).forEach(r => {
      console.log(`  Run ${r.runIndex}: ${r.completed}/${r.total} completed — ${r.resultsText.split('\n')[0]}`);
    });
  }

  if (failedRuns > 0) {
    console.log('\nFailed tests by run:');
    results.filter(r => r.failed > 0).forEach(r => {
      r.failedTests.forEach(t => {
        console.log(`  Run ${r.runIndex}: ${t.name} — ${t.message}`);
      });
    });
  }

  process.exit(passedRuns === RUNS ? 0 : 1);
}

main().catch(err => {
  console.error('Runner error:', err);
  server.close();
  process.exit(1);
});
