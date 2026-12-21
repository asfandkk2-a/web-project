const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  to: { type: String, trim: true, required: true },
  text: { type: String, trim: true, required: true }
}, { timestamps: true });
module.exports = mongoose.model('Message', schema);
