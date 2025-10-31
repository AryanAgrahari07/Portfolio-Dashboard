# Portfolio Dashboard

Real-time portfolio tracker that shows stock holdings grouped by sector. Fetches live prices from Yahoo Finance and financial metrics from Google Finance. Updates automatically every 15 seconds.

## Quick Start

**Backend:**
```bash
cd backend
npm install
npm run dev
```
Runs on http://localhost:4000

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000 (redirects to dashboard)

## Config

Holdings are defined in `backend/config/holdings.js`. Edit that file to add or modify your stocks.

For deployment, set `NEXT_PUBLIC_API_BASE` in `frontend/.env.local` to point to your backend URL.

## API

- `GET /api/portfolio` - Returns all holdings from config
- `GET /api/finance?tickers=TCS.NS,INFY.NS` - Fetches current prices and metrics
- `GET /api/portfolio/full` - Combined data with calculations, grouped by sector

## Data Sources

Uses Yahoo Finance for current market prices (CMP) and Google Finance for P/E ratios and earnings. Both are scraped server-side with caching to avoid rate limits. Yahoo data cached for 60 seconds, Google data for 5 minutes.

**Note:** These are unofficial sources and may break if the sites change their structure. Use at your own risk for actual trading decisions.
