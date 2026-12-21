const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  tutor: { type: String, required: true, trim: true },
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', default: null, index: true },
  day: {
    type: String,
    required: true,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  },
  start: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  end: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ }
}, { timestamps: true });

sessionSchema.pre('validate', function(next) {
  if (this.start && this.end && this.start >= this.end) {
    this.invalidate('end', 'End time must be later than start time.');
  }
  next();
});

module.exports = mongoose.model('Session', sessionSchema);
