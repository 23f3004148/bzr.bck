const crypto = require('crypto');
const OtpCode = require('../models/otpCode');

const OTP_EXPIRY_MINUTES = 10;

const generateCode = () => {
  const num = crypto.randomInt(100000, 999999);
  return String(num);
};

async function createOtp(email, purpose) {
  if (!email || !purpose) throw new Error('email and purpose are required');
  const normalized = String(email).toLowerCase().trim();
  await OtpCode.deleteMany({ email: normalized, purpose });
  const code = generateCode();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  await OtpCode.create({ email: normalized, purpose, code, expiresAt, consumed: false });
  return code;
}

async function verifyOtp({ email, code, purpose, consume = true }) {
  const normalized = String(email || '').toLowerCase().trim();
  const codeStr = String(code || '').trim();
  if (!normalized || !codeStr || !purpose) {
    throw new Error('Invalid OTP payload');
  }
  const record = await OtpCode.findOne({
    email: normalized,
    purpose,
    consumed: false,
    expiresAt: { $gt: new Date() },
    code: codeStr,
  });
  if (!record) {
    throw new Error('Invalid or expired OTP');
  }
  if (consume) {
    record.consumed = true;
    await record.save();
  }
  return true;
}

module.exports = {
  createOtp,
  verifyOtp,
};
