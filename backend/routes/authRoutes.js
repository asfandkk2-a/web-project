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
  if (++entry.count > 30) return res.status(429).json({ message: 'Too many authentication attempts. Try again in 15 minutes.' });
  next();
}
// Self-registration creates a NEW tutor profile, never links to an existing
// profile based on an unverified email, and cannot create an admin account.
router.post('/signup', limitAttempts, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = normalizedEmail(req.body?.email);
  const password = req.body?.password;
  if (!name || name.length > 120 || !validEmail(email) || !validPassword(password)) {
    return res.status(400).json({ message: 'Enter your name, valid email and a password of 8–128 characters.' });
  }
  if (req.body?.role !== undefined && req.body.role !== 'tutor') {
    return res.status(403).json({ message: 'Public registration is for tutors only.' });
  }
  try {
    if (await Account.exists({ email }) || await Tutor.exists({ email })) {
      return res.status(409).json({ message: 'This email is already registered. Sign in or contact your administrator.' });
    }
    const admin = await Account.findOne({ role: 'admin' });
    const passwordHash = await hashPassword(password);
    // Use only server-owned/default fields; never accept a tutor ID, role,
    // academy, status, rate, or data assignments from the signup request.
    const tutor = await Tutor.create({ name, email, status: 'active' });
    const account = await Account.create({
      name, email, role: 'tutor', tutorId: tutor._id,
      academy: admin?.academy || 'Tutorly', passwordHash
    });
    await signIn(account, res, 201);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'This email is already registered. Sign in or contact your administrator.' });
    // If registration was interrupted after profile creation, an admin can
    // finish creating its login; never delete an existing tutor's records.
    res.status(503).json({ message: 'Could not complete sign-up. Try signing in or contact your administrator if the email is already registered.' });
  }
});
const loginFor = role => async (req, res) => {
  try {
    const account = await Account.findOne({ email: normalizedEmail(req.body?.email) }).select('+passwordHash');
    if (!account || !(await verifyPassword(req.body?.password, account.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    if (role && account.role !== role) {
      return res.status(403).json({ message: 'This account belongs to the other portal. Choose the correct sign-in page.' });
    }
    if (account.role === 'tutor' && !await Tutor.exists({ _id: account.tutorId, status: 'active' })) {
      return res.status(403).json({ message: 'Your tutor account is not active. Contact your administrator.' });
    }
    await signIn(account, res);
  } catch {
    res.status(503).json({ message: 'Could not sign in. Please try again.' });
  }
};
router.post('/admin/login', limitAttempts, loginFor('admin'));
router.post('/tutor/login', limitAttempts, loginFor('tutor'));
// Preserve the original role-neutral endpoint for older clients.
router.post('/login', limitAttempts, loginFor(null));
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
