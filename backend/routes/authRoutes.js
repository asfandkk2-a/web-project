const express = require('express');
const Account = require('../models/Account');
const AuthSession = require('../models/AuthSession');
const Tutor = require('../models/Tutor');
const { requireAuth, adminOnly } = require('../middleware/auth');
const { digest, randomToken, hashPassword, verifyPassword } = require('../services/security');

const router = express.Router();
const publicUser = user => ({
  id: String(user._id), name: user.name, email: user.email, academy: user.academy,
  role: user.role, tutorId: user.tutorId ? String(user.tutorId) : null
});
async function signIn(account, res, status = 200) {
  const token = randomToken();
  await AuthSession.create({ tokenHash: digest(token), account: account._id, expiresAt: new Date(Date.now() + 7 * 86400000) });
  res.status(status).json({ token, user: publicUser(account) });
}
const { normalizedEmail, validEmail, validPassword } = require('../services/accountValidation');

// Bound repeated password attempts per IP. Use a shared limiter in a multi-instance deployment.
const attempts = new Map();
function limitAttempts(req, res, next) {
  const now = Date.now();
  if (attempts.size >= 10000) {
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    if (attempts.size >= 10000 && !attempts.has(req.ip)) return res.status(429).json({ message: 'Try again later.' });
  }
  let entry = attempts.get(req.ip);
  if (!entry || entry.until <= now) {
    entry = { count: 0, until: now + 15 * 60000 };
    attempts.set(req.ip, entry);
  }
  if (++entry.count > 30) return res.status(429).json({ message: 'Too many sign-in attempts. Try again in 15 minutes.' });
  next();
}
// Account creation is administrator-managed. Knowing a tutor's email is not
// sufficient to claim that tutor's account or access their students.
router.post('/signup', (req, res) => res.status(403).json({
  message: 'Ask your administrator to create your Tutorly account.'
}));
router.post('/login', limitAttempts, async (req, res) => {
  try {
    const account = await Account.findOne({ email: normalizedEmail(req.body?.email) }).select('+passwordHash');
    if (!account || !(await verifyPassword(req.body?.password, account.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    if (account.role === 'tutor' && !await Tutor.exists({ _id: account.tutorId, status: 'active' })) {
      return res.status(403).json({ message: 'Your tutor account is not active. Contact your administrator.' });
    }
    await signIn(account, res);
  } catch {
    res.status(503).json({ message: 'Could not sign in. Please try again.' });
  }
});
router.get('/me', requireAuth, (req, res) => res.json(publicUser(req.user)));
router.post('/logout', requireAuth, async (req, res) => {
  try { await AuthSession.deleteOne({ _id: req.authSession._id }); res.json({ message: 'Signed out' }); }
  catch { res.status(503).json({ message: 'Could not revoke session.' }); }
});
router.get('/accounts', requireAuth, adminOnly, async (req, res) => {
  try { res.json((await Account.find().sort({ name: 1 })).map(publicUser)); }
  catch { res.status(503).json({ message: 'Could not fetch accounts.' }); }
});
router.post('/accounts/tutor/:tutorId', requireAuth, adminOnly, async (req, res) => {
  try {
    const { tutorId } = req.params;
    const password = req.body?.password;
    if (!validPassword(password)) return res.status(400).json({ message: 'Use a password of 8–128 characters.' });
    if (!/^[a-fA-F0-9]{24}$/.test(tutorId)) return res.status(400).json({ message: 'Invalid tutor ID.' });
    const tutor = await Tutor.findOne({ _id: tutorId, status: 'active' });
    if (!tutor) return res.status(404).json({ message: 'Active tutor not found.' });
    const email = normalizedEmail(tutor.email);
    if (!validEmail(email)) return res.status(400).json({ message: 'This tutor needs a valid email address.' });
    if (await Account.exists({ tutorId: tutor._id }) || await Account.exists({ email })) {
      return res.status(409).json({ message: 'This tutor or email already has a login account.' });
    }
    const account = await Account.create({
      role: 'tutor', email, name: tutor.name, academy: req.user.academy,
      tutorId: tutor._id, passwordHash: await hashPassword(password)
    });
    res.status(201).json(publicUser(account));
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 503).json({
      message: error.code === 11000 ? 'This tutor or email already has a login account.' : 'Could not create tutor login.'
    });
  }
});
module.exports = router;
