const express = require('express');
const Session = require('../models/Session');
const Tutor = require('../models/Tutor');
const { adminOnly } = require('../middleware/auth');
const { sessionScope } = require('../services/sessionScope');
const router = express.Router();
const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && aEnd > bStart;

router.get('/', async (req, res) => {
  try {
    const filter = req.user.role === 'tutor' ? sessionScope(req.tutor) : {};
    res.json(await Session.find(filter).sort({ day: 1, start: 1 }));
  } catch {
    res.status(500).json({ message: 'Could not fetch classes' });
  }
});

router.post('/', adminOnly, async (req, res) => {
  try {
    const { title, tutorId, day, start, end } = req.body;
    if (!title || !tutorId || !day || !start || !end) {
      return res.status(400).json({ message: 'Class title, teacher, weekday, start time and end time are required.' });
    }
    const tutor = await Tutor.findById(tutorId);
    if (!tutor) return res.status(400).json({ message: 'Select an existing tutor.' });
    if (start >= end) return res.status(400).json({ message: 'End time must be later than start time.' });
    const existing = await Session.find({ day, $or: [{ tutorId: tutor._id }, { tutorId: null, tutor: tutor.name }] });
    const conflict = existing.find(item => overlaps(start, end, item.start, item.end));
    if (conflict) return res.status(409).json({
      message: `${tutor.name} already has a class on ${day} from ${conflict.start} to ${conflict.end}. Choose another time.`
    });
    const session = await Session.create({ title, tutor: tutor.name, tutorId: tutor._id, day, start, end });
    res.status(201).json(session);
  } catch {
    res.status(400).json({ message: 'Could not schedule class. Check the teacher and times.' });
  }
});
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const tutor = await Tutor.findById(req.body.tutorId);
    if (!tutor) return res.status(400).json({ message: 'Select an existing tutor.' });
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Class not found.' });
    const other = await Session.find({ day: session.day, _id: { $ne: session._id }, $or: [{ tutorId: tutor._id }, { tutorId: null, tutor: tutor.name }] });
    if (other.some(item => overlaps(session.start, session.end, item.start, item.end))) {
      return res.status(409).json({ message: 'This tutor already has an overlapping class.' });
    }
    session.tutorId = tutor._id;
    session.tutor = tutor.name;
    await session.save();
    res.json(session);
  } catch { res.status(400).json({ message: 'Could not link this class.' }); }
});

router.delete('/:id', adminOnly, async (req, res) => {
  try {
    const session = await Session.findByIdAndDelete(req.params.id);
    if (!session) return res.status(404).json({ message: 'Class not found' });
    res.json({ message: 'Class deleted successfully' });
  } catch {
    res.status(400).json({ message: 'Invalid class ID' });
  }
});
module.exports = router;
