const path = require('node:path');
const fs = require('node:fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Account = require('./models/Account');
const Tutor = require('./models/Tutor');
const tutorRoutes = require('./routes/tutorRoutes');
const studentRoutes = require('./routes/studentRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const authRoutes = require('./routes/authRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const messageRoutes = require('./routes/messageRoutes');
const { requireAuth } = require('./middleware/auth');

const app = express();
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(x => x.trim()) }));
app.use(express.json());
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'unavailable', database: connected ? 'connected' : 'not connected' });
});
app.use('/api/auth', authRoutes);
app.use('/api/tutors', requireAuth, tutorRoutes);
app.use('/api/students', requireAuth, studentRoutes);
app.use('/api/sessions', requireAuth, sessionRoutes);
app.use('/api/payments', requireAuth, paymentRoutes('fee'));
app.use('/api/payouts', requireAuth, paymentRoutes('payout'));
app.use('/api/messages', requireAuth, messageRoutes);
app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found.' }));

// The built React app and API can also run on one port.
const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (req, res) => res.json({ message: 'Tutorly API is running. Use npm run dev from the project root for the dashboard.' }));
}
if (require.main === module) {
  const port = process.env.PORT || 5000;
  const host = process.env.HOST || '127.0.0.1';
  (async () => {
    try {
      await connectDB();
      await Promise.all([Account.init(), Tutor.init()]); // enforce unique emails and tutor IDs before registration
      const server = app.listen(port, host, () => console.log(`Tutorly API: http://${host}:${port}`));
      server.on('error', async error => {
        console.error('Tutorly could not listen:', error.message);
        await mongoose.disconnect();
        process.exitCode = 1;
      });
    } catch (error) {
      console.error('Tutorly could not connect to MongoDB. Check backend/.env and that your MongoDB service is running:', error.message);
      await mongoose.disconnect();
      process.exitCode = 1;
    }
  })();
}
module.exports = app;
