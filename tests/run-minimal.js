const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const PORT = 8767;
const ROOT_DIR = path.dirname(__dirname);

const server = http.createServer((req, res) => {
  let filePath = path.join(ROOT_DIR, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200);
    res.end(data);
  });
});

async function main() {
  server.listen(PORT);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', msg => console.log(msg.text()));
  page.on('pageerror', err => console.log('PAGEERROR:', err.message));
  await page.goto(`http://localhost:${PORT}/tests/minimal-flaky.html`);

  // Poll the result element every 100ms and print it
  for (let i = 0; i < 50; i++) {
    await new Promise(r => setTimeout(r, 100));
    const text = await page.evaluate(() => {
      const el = document.getElementById('qunit-testresult');
      return el ? el.innerText : 'NO ELEMENT';
    });
    console.log(`[t=${(i+1)*100}ms]`, text.replace(/\n/g, ' | '));
  }

  await browser.close();
  server.close();
  process.exit(0);
}

main().catch(e => { console.error(e); server.close(); process.exit(1); });
