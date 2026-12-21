const mongoose = require('mongoose');

async function connectDB() {
  // Keep existing configured Atlas/local databases, otherwise use local MongoDB.
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tutorly';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected successfully');
}
module.exports = connectDB;
