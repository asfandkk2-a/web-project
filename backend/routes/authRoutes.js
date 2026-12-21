const express = require('express');
const Account = require('../models/Account');
const AuthSession = require('../models/AuthSession');
const Tutor = require('../models/Tutor');
const TutorInvite = require('../models/TutorInvite');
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
const normalizedEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const validEmail = email => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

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
router.post('/signup', limitAttempts, async (req, res) => {
  try {
    const { role, password, name, academy, code } = req.body;
    const email = normalizedEmail(req.body.email);
    if (!validEmail(email) || typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'Enter a valid email and a password of 8–128 characters.' });
    }
    if (await Account.exists({ email })) return res.status(409).json({ message: 'An account already exists. Sign in instead.' });
    let account;
    if (role === 'admin') {
      // The existing application is one academy. Public signup must not grant access to its records.
      if (!process.env.ADMIN_SETUP_CODE || typeof code !== 'string' || digest(code) !== digest(process.env.ADMIN_SETUP_CODE)) {
        return res.status(403).json({ message: 'A valid administrator setup code is required.' });
      }
      if (typeof name !== 'string' || !name.trim() || typeof academy !== 'string' || !academy.trim()) {
        return res.status(400).json({ message: 'Name and academy are required.' });
      }
      account = await Account.create({ role, email, name: name.trim(), academy: academy.trim(), passwordHash: await hashPassword(password) });
    } else if (role === 'tutor') {
      if (typeof code !== 'string') return res.status(400).json({ message: 'Enter the invitation code from your administrator.' });
      const invite = await TutorInvite.findOne({ codeHash: digest(code.trim()), expiresAt: { $gt: new Date() } });
      const tutor = invite && await Tutor.findOne({ _id: invite.tutor, email, status: 'active' });
      if (!tutor) return res.status(403).json({ message: 'Invitation is invalid, expired, or does not match your tutor email.' });
      account = await Account.create({ role, email, name: tutor.name, academy: invite.academy, tutorId: tutor._id, passwordHash: await hashPassword(password) });
      await TutorInvite.deleteOne({ _id: invite._id });
    } else {
      return res.status(400).json({ message: 'Select an account role.' });
    }
    await signIn(account, res, 201);
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? 'This account is already registered.' : 'Could not create account.' });
  }
});
router.post('/login', limitAttempts, async (req, res) => {
  try {
    const account = await Account.findOne({ email: normalizedEmail(req.body.email) }).select('+passwordHash');
    if (!account || !(await verifyPassword(req.body.password, account.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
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
router.post('/invites/:tutorId', requireAuth, adminOnly, async (req, res) => {
  try {
    const tutor = await Tutor.findOne({ _id: req.params.tutorId, status: 'active' });
    if (!tutor) return res.status(404).json({ message: 'Active tutor not found.' });
    if (await Account.exists({ tutorId: tutor._id })) return res.status(409).json({ message: 'This tutor already has an account.' });
    const code = randomToken();
    await TutorInvite.findOneAndUpdate({ tutor: tutor._id }, {
      codeHash: digest(code), academy: req.user.academy, expiresAt: new Date(Date.now() + 7 * 86400000)
    }, { upsert: true, runValidators: true });
    res.status(201).json({ code, email: tutor.email });
  } catch { res.status(400).json({ message: 'Could not generate invitation.' }); }
});
module.exports = router;
