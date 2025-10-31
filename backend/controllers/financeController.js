const { fetchYahooQuotes } = require('../services/yahooService');
const { fetchGoogleStats } = require('../services/googleService');
const { normalizeToYahooCandidates } = require('../utils/symbols');

const getFinanceData = async (req, res, next) => {
  try {
    const tickersParam = String(req.query.tickers || '').trim();
    if (!tickersParam) return res.json({});
    const rawInputs = tickersParam.split(',').map(s => s.trim()).filter(Boolean);
    // Expand inputs to Yahoo candidates (e.g., HDFCBANK -> [HDFCBANK.NS, HDFCBANK.BO])
    // and dedupe while preserving order
    const candidateSet = new Set();
    for (const token of rawInputs) {
      for (const cand of normalizeToYahooCandidates(token)) {
        if (!candidateSet.has(cand)) candidateSet.add(cand);
      }
    }
    const tickers = Array.from(candidateSet);

    const [yahooMap, googleMap] = await Promise.all([
      fetchYahooQuotes(tickers),
      fetchGoogleStats(tickers)
    ]);

    // Collapse back to original requested keys, picking first available candidate
    const result = {};
    for (const input of rawInputs) {
      const cands = normalizeToYahooCandidates(input);
      let chosen = null;
      for (const c of cands) {
        const cmp = yahooMap[c]?.cmp ?? null;
        if (cmp !== null) { chosen = c; break; }
      }
      const key = input; // return data under the original key provided
      if (chosen) {
        result[key] = {
          cmp: yahooMap[chosen]?.cmp ?? null,
          peRatio: googleMap[chosen]?.peRatio ?? null,
          latestEarnings: googleMap[chosen]?.latestEarnings ?? null
        };
      } else {
        result[key] = { cmp: null, peRatio: null, latestEarnings: null };
      }
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
};

module.exports = { getFinanceData };


