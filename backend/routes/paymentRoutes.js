const express = require('express');
const Payment = require('../models/Payment');
const Tutor = require('../models/Tutor');
const { adminOnly } = require('../middleware/auth');

module.exports = kind => {
  const router = express.Router();
  router.get('/', async (req, res) => {
    try {
      if (req.user.role === 'tutor' && kind !== 'payout') return res.status(403).json({ message: 'Student fee records are administrator-only.' });
      const filter = { kind, ...(req.user.role === 'tutor' ? { tutorId: req.user.tutorId } : {}) };
      const query = Payment.find(filter).sort({ createdAt: -1 });
      if (req.user.role === 'admin' && kind === 'payout') query.populate('tutorId', 'name');
      res.json(await query);
    } catch { res.status(503).json({ message: 'Could not fetch payments.' }); }
  });
  router.post('/', adminOnly, async (req, res) => {
    try {
      const { student, tutorId, description, amount, dueDate } = req.body;
      const fields = { kind, amount, status: 'Pending' };
      if (kind === 'fee') {
        if (typeof student !== 'string' || !student.trim()) return res.status(400).json({ message: 'Student name is required.' });
        fields.student = student.trim();
      } else {
        if (!await Tutor.exists({ _id: tutorId })) return res.status(400).json({ message: 'Select an existing tutor.' });
        if (typeof description !== 'string' || !description.trim() || !dueDate) return res.status(400).json({ message: 'Description and payment date are required.' });
        Object.assign(fields, { tutorId, description: description.trim(), dueDate });
      }
      res.status(201).json(await Payment.create(fields));
    } catch { res.status(400).json({ message: 'Could not create payment. Check the amount and other fields.' }); }
  });
  router.put('/:id', adminOnly, async (req, res) => {
    try {
      if (!['Paid', 'Pending'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid payment status.' });
      const payment = await Payment.findOneAndUpdate({ _id: req.params.id, kind }, { status: req.body.status }, { new: true, runValidators: true });
      if (!payment) return res.status(404).json({ message: 'Payment not found.' });
      res.json(payment);
    } catch { res.status(400).json({ message: 'Could not update payment.' }); }
  });
  router.delete('/:id', adminOnly, async (req, res) => {
    try {
      if (!await Payment.findOneAndDelete({ _id: req.params.id, kind })) return res.status(404).json({ message: 'Payment not found.' });
      res.json({ message: 'Payment deleted.' });
    } catch { res.status(400).json({ message: 'Could not delete payment.' }); }
  });
  return router;
};
