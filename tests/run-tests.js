const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const PORT = 8765;
const TESTS_DIR = __dirname;
const ROOT_DIR = path.dirname(TESTS_DIR);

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
    filePath = path.join(TESTS_DIR, 'index.html');
  }
  if (req.url === '/' || req.url === '/tests' || req.url === '/tests/') {
    filePath = path.join(TESTS_DIR, 'index.html');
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

async function runTests() {
  server.listen(PORT);
  console.log(`Test server running at http://localhost:${PORT}/tests/`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  page.on('console', msg => console.log('[BROWSER]', msg.type().toUpperCase(), msg.text()));
  page.on('pageerror', err => console.log('[BROWSER ERROR]', err.message));
  await page.goto(`http://localhost:${PORT}/tests/`);

  // Inject a reliable completion detector
  await page.evaluate(() => {
    window.__qunitDone = false;
    QUnit.on('runEnd', function() { window.__qunitDone = true; });
  });

  // Wait for QUnit to finish
  await page.waitForFunction(() => window.__qunitDone === true, { timeout: 300000 });

  // Extract results
  const results = await page.evaluate(() => {
    const el = document.getElementById('qunit-testresult');
    return el ? el.innerText : 'No results found';
  });

  // Extract failed tests details
  const failedTests = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.fail')).map(el => {
      const name = el.querySelector('.test-name');
      const message = el.querySelector('.test-message');
      return {
        name: name ? name.textContent : 'unknown',
        message: message ? message.textContent : '',
        html: el.innerHTML.substring(0, 500)
      };
    });
  });

  console.log('\n══════════════════════════════════════════════════════════════');
  console.log('  QUnit Results');
  console.log('══════════════════════════════════════════════════════════════');
  console.log(results);

  if (failedTests.length > 0) {
    console.log('\n──────────────────────────────────────────────────────────────');
    console.log('  Failed tests:');
    console.log('──────────────────────────────────────────────────────────────');
    failedTests.forEach((t, i) => {
      console.log(`\n${i + 1}. ${t.name}`);
      console.log(`   ${t.message}`);
    });
  }

  const passed = !results.includes('failed') || results.includes('0 failed');

  await browser.close();
  server.close();

  process.exit(passed ? 0 : 1);
}

runTests().catch(err => {
  console.error('Test runner error:', err);
  server.close();
  process.exit(1);
});
