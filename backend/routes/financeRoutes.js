const express = require('express');
const router = express.Router();

const { getFinanceData } = require('../controllers/financeController');

router.get('/', getFinanceData);

module.exports = router;


