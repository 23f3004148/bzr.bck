const adminService = require('../services/adminService');
const { getBillingConfig } = require('../utils/sessionBilling');
const { handleServiceError } = require('./controllerUtils');

const getProvider = async (req, res) => {
  try {
    const defaultProvider = await adminService.getDefaultProvider();
    res.json({ defaultProvider });
  } catch (err) {
    handleServiceError(res, err, 'Failed to fetch provider config');
  }
};

const getSupportContact = async (req, res) => {
  try {
    const supportPhone = await adminService.getSupportContact();
    res.json({ supportPhone });
  } catch (err) {
    handleServiceError(res, err, 'Failed to fetch support contact');
  }
};

const getCreditPricing = async (req, res) => {
  try {
    const pricing = await adminService.getCreditPricing();
    res.json(pricing);
  } catch (err) {
    handleServiceError(res, err, 'Failed to fetch credit pricing');
  }
};

// Public (non-sensitive) billing config so clients can implement local hard
// stops based on remaining credits.
const getSessionBilling = async (req, res) => {
  try {
    const cfg = await getBillingConfig();
    res.json(cfg);
  } catch (err) {
    handleServiceError(res, err, 'Failed to fetch session billing config');
  }
};

module.exports = {
  getProvider,
  getSupportContact,
  getCreditPricing,
  getSessionBilling,
};
