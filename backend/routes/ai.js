const express = require('express');
const router = express.Router();
const { suggestPrice } = require('../controllers/aiController');

router.post('/suggest-price', suggestPrice);

module.exports = router;
