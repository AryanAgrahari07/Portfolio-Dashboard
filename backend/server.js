const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const portfolioRoutes = require('./routes/portfolioRoutes');
const financeRoutes = require('./routes/financeRoutes');
const { errorHandler } = require('./utils/errorHandler');

const PORT = process.env.PORT || 4000;

app.use('/api/portfolio', portfolioRoutes);
app.use('/api/finance', financeRoutes);

// Combined route mounted here to keep grouping tidy
const { getFullPortfolio } = require('./controllers/portfolioController');
app.get('/api/portfolio/full', getFullPortfolio);

app.use(errorHandler);

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});


