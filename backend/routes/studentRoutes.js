const express = require('express');
const Student = require('../models/Student');
const router = express.Router();
const { adminOnly } = require('../middleware/auth');
const scope = req => req.user.role === 'tutor' ? { tutor: req.user.tutorId } : {};

router.get('/', async (req, res) => {
  try { res.json(await Student.find(scope(req)).populate('tutor', 'name subject').sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: 'Could not fetch students', error: error.message }); }
});
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findOne({ ...scope(req), _id: req.params.id }).populate('tutor', 'name subject');
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) { res.status(400).json({ message: 'Invalid student ID', error: error.message }); }
});
router.post('/', adminOnly, async (req, res) => {
  try { const student = await Student.create(req.body); res.status(201).json(student); }
  catch (error) { res.status(400).json({ message: 'Could not create student', error: error.message }); }
});
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) { res.status(400).json({ message: 'Could not update student', error: error.message }); }
});
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json({ message: 'Student deleted successfully' });
  } catch (error) { res.status(400).json({ message: 'Could not delete student', error: error.message }); }
});
module.exports = router;
