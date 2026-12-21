const express = require('express');
const Tutor = require('../models/Tutor');
const router = express.Router();
const { adminOnly } = require('../middleware/auth');
const scope = req => req.user.role === 'tutor' ? { _id: req.user.tutorId } : {};

router.get('/', async (req, res) => {
  try { res.json(await Tutor.find(scope(req)).sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: 'Could not fetch tutors', error: error.message }); }
});
router.get('/:id', async (req, res) => {
  try {
    if (req.user.role === 'tutor' && String(req.user.tutorId) !== req.params.id) return res.status(404).json({ message: 'Tutor not found' });
    const tutor = await Tutor.findById(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Tutor not found' });
    res.json(tutor);
  } catch (error) { res.status(400).json({ message: 'Invalid tutor ID', error: error.message }); }
});
router.post('/', adminOnly, async (req, res) => {
  try { const tutor = await Tutor.create(req.body); res.status(201).json(tutor); }
  catch (error) { res.status(400).json({ message: 'Could not create tutor', error: error.message }); }
});
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const tutor = await Tutor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!tutor) return res.status(404).json({ message: 'Tutor not found' });
    res.json(tutor);
  } catch (error) { res.status(400).json({ message: 'Could not update tutor', error: error.message }); }
});
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    const tutor = await Tutor.findByIdAndDelete(req.params.id);
    if (!tutor) return res.status(404).json({ message: 'Tutor not found' });
    res.json({ message: 'Tutor deleted successfully' });
  } catch (error) { res.status(400).json({ message: 'Could not delete tutor', error: error.message }); }
});
module.exports = router;
