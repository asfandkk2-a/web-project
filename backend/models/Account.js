const mongoose = require('mongoose');
const accountSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  academy: { type: String, required: true, trim: true },
  role: { type: String, enum: ['admin', 'tutor'], required: true },
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', default: null },
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true });
accountSchema.index({ tutorId: 1 }, { unique: true, partialFilterExpression: { tutorId: { $type: 'objectId' } } });
module.exports = mongoose.model('Account', accountSchema);
