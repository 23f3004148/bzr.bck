const express = require('express');
const { authRequired } = require('../middleware/auth');
const { getProvider, getSupportContact, getCreditPricing, getSessionBilling } = require('../controllers/configController');

const router = express.Router();

router.get('/provider', authRequired, getProvider);
router.get('/support-contact', getSupportContact);
router.get('/pricing', getCreditPricing);
router.get('/session-billing', getSessionBilling);

module.exports = router;
