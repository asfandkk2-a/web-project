const mongoose = require('mongoose');
const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  grade: { type: String, trim: true, default: '' },
  subject: { type: String, trim: true, default: '' },
  tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', default: null },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Student', studentSchema);
