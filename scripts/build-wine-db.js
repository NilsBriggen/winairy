const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const readline = require('readline');

const DATA_DIR = path.join(__dirname, '..', 'data');
const OUT_DIR = path.join(__dirname, '..', 'data');

const LWIN_XLSX = path.join(DATA_DIR, 'LWINdatabase.xlsx');
const XWINES_WINES_CSV = path.join(DATA_DIR, 'XWines_Full_100K_wines.csv');
const XWINES_RATINGS_CSV = path.join(DATA_DIR, 'XWines_Full_21M_ratings.csv');

/** Parse a single CSV line, respecting double-quoted fields. */
function parseCSVLine(line) {
  const cols = [];
  let col = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cols.push(col);
      col = '';
    } else {
      col += ch;
    }
  }
  cols.push(col);
  return cols;
}

function normaliseColor(colour) {
  const c = String(colour || '').toLowerCase().trim();
  if (c.includes('red')) return 'red';
  if (c.includes('white')) return 'white';
  if (c.includes('rosé') || c.includes('rose')) return 'rosé';
  if (c.includes('sparkling') || c.includes('gasified')) return 'sparkling';
  if (c.includes('dessert') || c.includes('port') || c.includes('fortified')) return 'dessert';
  if (c.includes('mixed')) return 'red';
  return 'red';
}

function tokenise(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2);
}

function buildPrefixIndex(wines) {
  const index = {};
  wines.forEach(wine => {
    const tokens = [
      ...tokenise(wine.name),
      ...tokenise(wine.producer),
      ...tokenise(wine.region),
    ];
    const uniqueTokens = [...new Set(tokens)];
    uniqueTokens.forEach(token => {
      for (let i = 1; i <= Math.min(4, token.length); i++) {
        const prefix = token.slice(0, i);
        if (!index[prefix]) index[prefix] = [];
        if (index[prefix].length < 500) {
          index[prefix].push(wine.id);
        }
      }
    });
  });
  for (const key in index) {
    index[key] = [...new Set(index[key])];
  }
  return index;
}

async function computeXWinesRatings() {
  const ratingsPath = XWINES_RATINGS_CSV;
  if (!fs.existsSync(ratingsPath)) {
    console.log('X-Wines ratings CSV not found, skipping ratings');
    return new Map();
  }

  console.log('Computing average ratings from X-Wines (streaming)…');
  const startTime = Date.now();
  const stats = new Map();

  const fileStream = fs.createReadStream(ratingsPath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let lineNum = 0;
  let headerParsed = false;
  let wineIdIdx = -1;
  let ratingIdx = -1;

  for await (const line of rl) {
    lineNum++;
    if (lineNum % 1000000 === 0) {
      process.stdout.write(`\r  ${(lineNum / 1000000).toFixed(1)}M lines…`);
    }

    const cols = parseCSVLine(line);
    if (!headerParsed) {
      wineIdIdx = cols.indexOf('WineID');
      ratingIdx = cols.indexOf('Rating');
      headerParsed = true;
      continue;
    }

    if (wineIdIdx < 0 || ratingIdx < 0) continue;
    const wineId = parseInt(cols[wineIdIdx], 10);
    const rating = parseFloat(cols[ratingIdx]);
    if (isNaN(wineId) || isNaN(rating)) continue;

    const s = stats.get(wineId);
    if (s) { s.sum += rating; s.count += 1; }
    else { stats.set(wineId, { sum: rating, count: 1 }); }
  }

  console.log(`\r  ${(lineNum / 1000000).toFixed(1)}M lines in ${((Date.now() - startTime) / 1000).toFixed(1)}s`);

  const averages = new Map();
  for (const [wineId, s] of stats) {
    averages.set(wineId, s.sum / s.count);
  }
  console.log(`  Averages for ${averages.size.toLocaleString()} wines`);
  return averages;
}

function parseLWIN() {
  if (!fs.existsSync(LWIN_XLSX)) {
    console.log('LWINdatabase.xlsx not found');
    return [];
  }

  console.log('Parsing LWINdatabase.xlsx…');
  const xlsx = require('xlsx');
  const wb = xlsx.readFile(LWIN_XLSX);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(ws);
  console.log(`  LWIN rows: ${rows.length.toLocaleString()}`);

  return rows.map(r => {
    const producer = String(r.PRODUCER_NAME || '').trim();
    const wineName = String(r.WINE || '').trim();
    const displayName = String(r.DISPLAY_NAME || '').trim();
    const name = displayName || (producer && wineName && producer !== 'NA' ? `${producer}, ${wineName}` : wineName || producer || 'Unknown');
    const classification = String(r.CLASSIFICATION || '').trim();
    const hasClassification = classification && classification !== 'NA';

    return {
      _source: 'lwin',
      _lwin: String(r.LWIN || ''),
      name,
      producer: producer !== 'NA' ? producer : '',
      region: String(r.REGION || '').trim() !== 'NA' ? String(r.REGION || '').trim() : '',
      subRegion: String(r.SUB_REGION || '').trim() !== 'NA' ? String(r.SUB_REGION || '').trim() : '',
      country: String(r.COUNTRY || '').trim() !== 'NA' ? String(r.COUNTRY || '').trim() : '',
      color: normaliseColor(r.COLOUR),
      type: String(r.TYPE || 'Still').trim(),
      classification: hasClassification ? classification : null,
      _hasClassification: hasClassification,
      _xwinesId: null,
    };
  });
}

function parseXWinesWines() {
  if (!fs.existsSync(XWINES_WINES_CSV)) {
    console.log('XWines_Full_100K_wines.csv not found');
    return [];
  }

  console.log('Parsing XWines_Full_100K_wines.csv…');
  const content = fs.readFileSync(XWINES_WINES_CSV, 'utf8');
  const lines = content.trim().split('\n');
  const headers = parseCSVLine(lines[0]).map(h => h.trim().replace(/^"|"$/g, ''));

  const wineIdIdx = headers.indexOf('WineID');
  const nameIdx = headers.indexOf('WineName');
  const typeIdx = headers.indexOf('Type');
  const countryIdx = headers.indexOf('Country');
  const regionIdx = headers.indexOf('RegionName');
  const wineryIdx = headers.indexOf('WineryName');

  const wines = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const name = (cols[nameIdx] || '').replace(/^"|"$/g, '');
    const type = (cols[typeIdx] || '').replace(/^"|"$/g, '');
    const country = (cols[countryIdx] || '').replace(/^"|"$/g, '');
    const region = (cols[regionIdx] || '').replace(/^"|"$/g, '');
    const winery = (cols[wineryIdx] || '').replace(/^"|"$/g, '');
    const wineId = parseInt((cols[wineIdIdx] || '').replace(/^"|"$/g, ''), 10);

    if (!name || isNaN(wineId)) continue;

    wines.push({
      _source: 'xwines',
      _lwin: '',
      name,
      producer: winery || '',
      region: region || '',
      subRegion: '',
      country: country || '',
      color: normaliseColor(type),
      type: type || 'Still',
      classification: null,
      _hasClassification: false,
      _xwinesId: wineId,
    });
  }

  console.log(`  X-Wines rows: ${wines.length.toLocaleString()}`);
  return wines;
}

function stripInternal(w) {
  return {
    id: w.id,
    name: w.name,
    producer: w.producer,
    region: w.region,
    subRegion: w.subRegion,
    country: w.country,
    color: w.color,
    type: w.type,
    classification: w.classification,
    xRating: w.xRating,
  };
}

async function main() {
  const allStart = Date.now();

  // 1. Parse sources
  const lwinWines = parseLWIN();
  const xwinesWines = parseXWinesWines();
  const xwinesRatings = await computeXWinesRatings();

  // 2. Merge using Map for O(1) dedup
  console.log('\nMerging datasets…');
  const seen = new Map(); // dedupKey -> index in merged array
  const merged = [];
  let nextId = 1;

  function dedupKey(w) {
    return `${w.name.toLowerCase().trim()}|${w.producer.toLowerCase().trim()}|${w.country.toLowerCase().trim()}`;
  }

  // Add LWIN first
  for (const w of lwinWines) {
    const key = dedupKey(w);
    if (seen.has(key)) continue;
    seen.set(key, merged.length);
    merged.push({ ...w, id: nextId++, xRating: null });
  }

  // Add X-Wines, enriching existing records with ratings
  for (const w of xwinesWines) {
    const key = dedupKey(w);
    const existingIdx = seen.get(key);
    if (existingIdx !== undefined) {
      const existing = merged[existingIdx];
      if (w._xwinesId && xwinesRatings.has(w._xwinesId)) {
        existing.xRating = xwinesRatings.get(w._xwinesId);
      }
      continue;
    }
    seen.set(key, merged.length);
    const rating = (w._xwinesId && xwinesRatings.has(w._xwinesId)) ? xwinesRatings.get(w._xwinesId) : null;
    merged.push({ ...w, id: nextId++, xRating: rating });
  }

  console.log(`  Merged total: ${merged.length.toLocaleString()} wines`);
  console.log(`  With ratings: ${merged.filter(w => w.xRating !== null).length.toLocaleString()}`);

  // 3. Build prefix index for all wines
  console.log('Building prefix index…');
  const allWines = merged.map(s => stripInternal(s));
  const prefixIndex = buildPrefixIndex(allWines);
  console.log(`  Prefixes: ${Object.keys(prefixIndex).length.toLocaleString()}`);

  // 4. Output single database (streaming gzip)
  console.log('Writing database…');
  const dbPath = path.join(OUT_DIR, 'wine-db.json.gz');
  const gzip = zlib.createGzip({ level: 9 });
  const outStream = fs.createWriteStream(dbPath);
  gzip.pipe(outStream);

  gzip.write('{"version":1,"count":' + merged.length + ',"prefixes":' + Object.keys(prefixIndex).length + ',"wines":[');
  let first = true;
  for (const w of allWines) {
    if (!first) gzip.write(',');
    first = false;
    gzip.write(JSON.stringify(w));
  }
  gzip.write('],"prefixIndex":' + JSON.stringify(prefixIndex) + '}');
  gzip.end();

  await new Promise((resolve, reject) => {
    outStream.on('finish', resolve);
    outStream.on('error', reject);
  });

  const dbSize = fs.statSync(dbPath).size;
  console.log(`  wine-db.json.gz: ${merged.length.toLocaleString()} wines, ${(dbSize / 1024 / 1024).toFixed(1)} MB`);

  // Clean up old split-database files
  ['wine-db-core.json', 'wine-db-core.json.gz', 'wine-db-full.json.gz'].forEach(f => {
    const p = path.join(OUT_DIR, f);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
      console.log(`  Removed old ${f}`);
    }
  });

  console.log(`\nBuild complete in ${((Date.now() - allStart) / 1000).toFixed(1)}s`);
}

main().catch(err => {
  console.error('Build failed:', err);
  process.exit(1);
});
