const { fetchYahooQuotes } = require('../services/yahooService');
const { fetchGoogleStats } = require('../services/googleService');
const holdingsConfig = require('../config/holdings');

function toFixedNumber(value, decimals = 2) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return Number(value.toFixed(decimals));
}

const getPortfolio = async (_req, res, next) => {
  try {
    const holdings = holdingsConfig;
    res.json(holdings);
  } catch (err) {
    next(err);
  }
};

const getFullPortfolio = async (_req, res, next) => {
  try {
    const holdings = holdingsConfig;
    const tickers = holdings.map(h => h.ticker).filter(Boolean);

    const [yahooMap, googleMap] = await Promise.all([
      fetchYahooQuotes(tickers),
      fetchGoogleStats(tickers)
    ]);

    const rows = [];
    let totalInvestment = 0;
    for (const h of holdings) {
      const cmp = yahooMap[h.ticker]?.cmp ?? null;
      const peRatio = googleMap[h.ticker]?.peRatio ?? null;
      const latestEarnings = googleMap[h.ticker]?.latestEarnings ?? null;

      const investment = h.purchasePrice * h.quantity;
      const presentValue = (cmp ?? 0) * h.quantity;
      const gainLoss = presentValue - investment;
      totalInvestment += investment;

      rows.push({
        stock: h.stock,
        exchange: h.exchange,
        sector: h.sector,
        purchasePrice: h.purchasePrice,
        quantity: h.quantity,
        investment: toFixedNumber(investment),
        cmp: cmp !== null ? toFixedNumber(cmp) : null,
        presentValue: toFixedNumber(presentValue),
        gainLoss: toFixedNumber(gainLoss),
        peRatio: peRatio !== null ? toFixedNumber(peRatio, 2) : null,
        latestEarnings: latestEarnings || null,
        ticker: h.ticker
      });
    }

    const enriched = rows.map(r => ({
      ...r,
      portfolioPercent: r.investment && totalInvestment ? toFixedNumber((r.investment / totalInvestment) * 100, 2) : null
    }));

    const bySector = {};
    for (const r of enriched) {
      if (!bySector[r.sector]) {
        bySector[r.sector] = { sector: r.sector, totalInvestment: 0, totalPresentValue: 0, totalGainLoss: 0, holdings: [] };
      }
      bySector[r.sector].holdings.push(r);
      bySector[r.sector].totalInvestment += r.investment || 0;
      bySector[r.sector].totalPresentValue += r.presentValue || 0;
      bySector[r.sector].totalGainLoss += r.gainLoss || 0;
    }

    const sectorGroups = Object.values(bySector).map(s => ({
      sector: s.sector,
      totalInvestment: toFixedNumber(s.totalInvestment),
      totalPresentValue: toFixedNumber(s.totalPresentValue),
      totalGainLoss: toFixedNumber(s.totalGainLoss),
      holdings: s.holdings
    }));

    res.json({
      totalInvestment: toFixedNumber(totalInvestment),
      sectors: sectorGroups
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getPortfolio, getFullPortfolio };


