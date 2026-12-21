const mongoose = require('mongoose');
const tutorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, default: '' },
  subject: { type: String, trim: true, default: '' },
  hourlyRate: { type: Number, min: 0, default: 0 },
  bio: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Tutor', tutorSchema);
