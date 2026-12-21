const Account = require('../models/Account');
const AuthSession = require('../models/AuthSession');
const Tutor = require('../models/Tutor');
const { digest } = require('../services/security');

async function requireAuth(req, res, next) {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.get('authorization') || '')?.[1];
  if (!token) return res.status(401).json({ message: 'Please sign in to Tutorly.' });
  try {
    const session = await AuthSession.findOne({ tokenHash: digest(token), expiresAt: { $gt: new Date() } });
    const user = session && await Account.findById(session.account);
    if (!user) return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    if (user.role === 'tutor') {
      const tutor = user.tutorId && await Tutor.findOne({ _id: user.tutorId, status: 'active' });
      if (!tutor) return res.status(403).json({ message: 'Your tutor account is not active. Contact your administrator.' });
      req.tutor = tutor;
    }
    req.user = user;
    req.authSession = session;
    next();
  } catch {
    res.status(503).json({ message: 'Could not verify your session. Please try again.' });
  }
}
function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Only administrators can change these records.' });
  next();
}
module.exports = { requireAuth, adminOnly };
