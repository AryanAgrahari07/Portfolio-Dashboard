// Basic mappings for common BSE numeric codes -> NSE symbols (extend as needed)
const BSE_TO_NSE = {
  '500325': 'RELIANCE',
  '532540': 'TCS',
  '500180': 'HDFCBANK',
  '532174': 'ICICIBANK',
  '500112': 'SBIN',
  '500696': 'HINDUNILVR',
  '500510': 'LT',
  '532215': 'AXISBANK',
  '532500': 'MARUTI',
  '500400': 'TATAPOWER',
  '506401': 'DEEPAKNTR',
  '500331': 'PIDILITIND',
};

function isNumericCode(s) {
  return /^[0-9]{5,6}$/.test(s);
}

function normalizeToYahooCandidates(raw) {
  // Accept forms: TCS.NS, RELIANCE.BO, HDFCBANK, 532174
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return [];
  if (s.includes('.')) return [s];

  // If numeric, map to NSE if known
  if (isNumericCode(s) && BSE_TO_NSE[s]) {
    return [`${BSE_TO_NSE[s]}.NS`];
  }

  // Default to NSE suffix first, with a fallback BO candidate
  return [`${s}.NS`, `${s}.BO`];
}

function toGoogleSymbol(ticker) {
  // TCS.NS -> TCS:NSE, RELIANCE.BO -> RELIANCE:BSE
  const [sym, suf] = ticker.split('.');
  if (suf === 'NS') return `${sym}:NSE`;
  if (suf === 'BO') return `${sym}:BSE`;
  return sym;
}

module.exports = { normalizeToYahooCandidates, toGoogleSymbol };


