const axios = require('axios');
const cheerio = require('cheerio');
const cache = require('../utils/cache');

const YAHOO_TTL_SECONDS = 60;

function formatYahooSymbolFromTicker(ticker) {
  // Already in Yahoo format like TCS.NS or RELIANCE.BO
  if (ticker.includes('.')) return ticker;
  return ticker;
}

function mapBSEToNSEForYahoo(ticker) {
  // ticker expected like RELIANCE.BO or numeric BSE codes not used here
  if (ticker.endsWith('.BO')) {
    const base = ticker.replace(/\.BO$/, '');
    return `${base}.NS`;
  }
  return ticker;
}

async function fetchYahooCMPFallback(symbol) {
  // Try Chart API first
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`;
    const { data } = await axios.get(url, {
      timeout: 12000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://finance.yahoo.com/'
      }
    });
    const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
    if (typeof price === 'number') return price;
  } catch (_) {}

  // Fallback to HTML page scraping
  try {
    const pageUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`;
    const { data: html } = await axios.get(pageUrl, {
      timeout: 12000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://finance.yahoo.com/'
      }
    });
    const jsonMatch = html.match(/"regularMarketPrice"\s*:\s*\{\s*"raw"\s*:\s*([0-9.]+)/);
    if (jsonMatch && jsonMatch[1]) return Number(jsonMatch[1]);
    const $ = cheerio.load(html);
    const val = $('fin-streamer[data-field="regularMarketPrice"]').first().attr('data-value');
    if (val) {
      const num = Number(String(val).replace(/,/g, ''));
      if (!Number.isNaN(num)) return num;
    }
  } catch (_) {}
  return null;
}

async function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

async function fetchYahooQuotes(tickers) {
  const result = {};
  if (!tickers || tickers.length === 0) return result;

  const cacheKey = `yahoo:${tickers.sort().join(',')}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  // Skip batch (401 often). Fetch individually in small parallel batches
  const YAHOO_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://finance.yahoo.com/',
    'Connection': 'keep-alive'
  };

  async function fetchSingleQuoteChart(symbol) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`;
      console.log('[yahoo-chart] requesting:', symbol);
      const { data } = await axios.get(url, { timeout: 12000, headers: YAHOO_HEADERS });
      const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (typeof price === 'number') { console.log('[yahoo-chart] ✓', symbol, '=', price); return price; }
    } catch (err) { console.warn('[yahoo-chart] ✗', symbol, err?.response?.status || err?.message); }
    return null;
  }

  async function fetchSingleQuoteHTML(symbol) {
    try {
      const pageUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`;
      console.log('[yahoo-html] requesting:', symbol);
      const { data: html } = await axios.get(pageUrl, { timeout: 15000, headers: YAHOO_HEADERS });
      const jsonMatch = html.match(/"regularMarketPrice"\s*:\s*\{\s*"raw"\s*:\s*([0-9.]+)/);
      if (jsonMatch && jsonMatch[1]) { const price = Number(jsonMatch[1]); if (!Number.isNaN(price)) { console.log('[yahoo-html] ✓ JSON', symbol, '=', price); return price; } }
      const $ = cheerio.load(html);
      const val = $('fin-streamer[data-field="regularMarketPrice"]').first().attr('data-value');
      if (val) { const num = Number(String(val).replace(/,/g, '')); if (!Number.isNaN(num)) { console.log('[yahoo-html] ✓ Cheerio', symbol, '=', num); return num; } }
    } catch (err) { console.warn('[yahoo-html] ✗', symbol, err?.response?.status || err?.message); }
    return null;
  }

  async function fetchSingleQuote(symbol) {
    // Prefer Chart API first
    let price = await fetchSingleQuoteChart(symbol);
    if (price !== null) return price;
    price = await fetchSingleQuoteHTML(symbol);
    return price;
  }

  const batchSize = 5;
  for (let i = 0; i < tickers.length; i += batchSize) {
    const batch = tickers.slice(i, i + batchSize);
    
    await Promise.all(batch.map(async (raw) => {
      const sym = mapBSEToNSEForYahoo(formatYahooSymbolFromTicker(raw));
      const price = await fetchSingleQuote(sym);
      result[raw] = { cmp: price };
      
    }));
    if (i + batchSize < tickers.length) await delay(500);
  }

  // Per-symbol fallback with throttle for any missing entries
  for (const raw of tickers) {
    const sym = mapBSEToNSEForYahoo(formatYahooSymbolFromTicker(raw));
    if (!result[raw]?.cmp && !result[sym]?.cmp) {
      const price = await fetchYahooCMPFallback(sym);
      if (price !== null) {
        result[raw] = { cmp: price };
        await delay(150);
      }
    }
  }

  cache.set(cacheKey, result, YAHOO_TTL_SECONDS);
  return result;
}

module.exports = { fetchYahooQuotes };


