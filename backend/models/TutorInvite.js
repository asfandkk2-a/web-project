const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', required: true, unique: true },
  academy: { type: String, required: true },
  codeHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}, { timestamps: true });
module.exports = mongoose.model('TutorInvite', schema);
