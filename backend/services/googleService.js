const axios = require('axios');
const cheerio = require('cheerio');
const cache = require('../utils/cache');

const GOOGLE_TTL_SECONDS = 300; // 5 minutes for P/E and earnings

function extractFromGoogleFinanceHtml(html) {
  // Heuristic extraction: look for JSON in "data-async-context" blocks or common labels
  // Fallback to simple regex scans for P/E and earnings labels
  const result = { peRatio: null, latestEarnings: null };

  // P/E ratio often appears as: "P/E ratio" followed by a number
  const peMatch = html.match(/P\/?E\s*ratio[^\d]*([\d,.]+)\b/i);
  if (peMatch && peMatch[1]) {
    const num = Number(peMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(num)) result.peRatio = num;
  }

  // Latest earnings heuristic: search for Net income or Earnings with currency
  const earnMatch = html.match(/Net\s*income[^\d₹$€]*([₹$€]?[\d,.]+\s*(?:Cr|B|M)?)/i) ||
                    html.match(/Earnings[^\d₹$€]*([₹$€]?[\d,.]+\s*(?:Cr|B|M)?)/i);
  if (earnMatch && earnMatch[1]) {
    result.latestEarnings = earnMatch[1].trim();
  }

  return result;
}

function extractWithCheerio(html) {
  const $ = cheerio.load(html);
  const out = { peRatio: null, latestEarnings: null };

  $('.gyFHrc').each((_, el) => {
    const label = $(el).find('.mfs7Fc').text().trim().toLowerCase();
    const value = $(el).find('.P6K39c').text().trim();
    if (!label || !value) return;
    if (label.includes('p/e') || label.includes('pe ratio')) {
      const num = Number(value.replace(/,/g, ''));
      if (!Number.isNaN(num)) out.peRatio = num;
    }
  });

  const bodyText = $('body').text();
  const qMatch = bodyText.match(/Q[1-4]\s+20\d{2}/);
  if (qMatch) out.latestEarnings = qMatch[0];
  return out;
}

function mapTickerToGoogleSymbol(t) {
  // Convert TCS.NS -> TCS:NSE, RELIANCE.BO -> RELIANCE:BSE
  const [sym, suf] = t.split('.');
  if (suf === 'NS') return `${sym}:NSE`;
  if (suf === 'BO') return `${sym}:BSE`;
  return sym;
}

async function fetchGoogleStats(tickers) {
  const aggregated = {};
  if (!tickers || tickers.length === 0) return aggregated;

  const cacheKey = `google:${tickers.sort().join(',')}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const requests = tickers.map(async (t) => {
    try {
      const googleSymbol = mapTickerToGoogleSymbol(t);
      const url = `https://www.google.com/finance/quote/${encodeURIComponent(googleSymbol)}`;
      const { data: html } = await axios.get(url, {
        timeout: 12000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': 'https://www.google.com/finance/'
        }
      });
      // Prefer cheerio selectors; fallback to regex
      let { peRatio, latestEarnings } = extractWithCheerio(html);
      if (peRatio === null && latestEarnings === null) {
        const f = extractFromGoogleFinanceHtml(html);
        peRatio = f.peRatio; latestEarnings = f.latestEarnings;
      }
      aggregated[t] = { peRatio: peRatio ?? null, latestEarnings: latestEarnings ?? null };
    } catch (err) {
      aggregated[t] = { peRatio: null, latestEarnings: null };
    }
  });

  await Promise.all(requests);
  cache.set(cacheKey, aggregated, GOOGLE_TTL_SECONDS);
  return aggregated;
}

module.exports = { fetchGoogleStats };


