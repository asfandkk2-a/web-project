const express = require('express');
const Session = require('../models/Session');
const router = express.Router();

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && aEnd > bStart;

router.get('/', async (req, res) => {
  try {
    const sessions = await Session.find().sort({ day: 1, start: 1 });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: 'Could not fetch classes', error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, tutor, day, start, end } = req.body;
    if (!title || !tutor || !day || !start || !end) {
      return res.status(400).json({ message: 'Class title, teacher, weekday, start time and end time are required.' });
    }
    if (start >= end) {
      return res.status(400).json({ message: 'End time must be later than start time.' });
    }

    const existing = await Session.find({
      tutor: { $regex: new RegExp('^' + tutor.trim().replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '$', 'i') },
      day
    });

    const conflict = existing.find(item => overlaps(start, end, item.start, item.end));
    if (conflict) {
      return res.status(409).json({
        message: `${tutor} already has a class on ${day} from ${conflict.start} to ${conflict.end}. Choose another time.`
      });
    }

    const session = await Session.create({ title, tutor: tutor.trim(), day, start, end });
    res.status(201).json(session);
  } catch (error) {
    res.status(400).json({ message: 'Could not schedule class', error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const session = await Session.findByIdAndDelete(req.params.id);
    if (!session) return res.status(404).json({ message: 'Class not found' });
    res.json({ message: 'Class deleted successfully' });
  } catch (error) {
    res.status(400).json({ message: 'Invalid class ID', error: error.message });
  }
});

module.exports = router;
