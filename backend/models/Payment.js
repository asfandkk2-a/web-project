const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  kind: { type: String, enum: ['fee', 'payout'], required: true },
  student: { type: String, trim: true },
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tutor', index: true },
  description: { type: String, trim: true },
  amount: { type: Number, required: true, min: 0.01, max: 100000000 },
  status: { type: String, enum: ['Paid', 'Pending'], default: 'Pending' },
  dueDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ }
}, { timestamps: true });
module.exports = mongoose.model('Payment', schema);
