const mongoose = require('mongoose');
const app = require('./server');
const connectDB = require('./config/db');
const Account = require('./models/Account');
const Tutor = require('./models/Tutor');

// Reuse the connection and index initialization across warm invocations.
// Concurrent requests share the same in-flight initialization; failures can retry.
function createVercelHandler({
  app, connect, isConnected, initialize, getUri, reportError = () => {}
}) {
  let pending;
  let initialized = false;

  async function ensureReady() {
    if (initialized && isConnected()) return;
    if (!pending) {
      pending = (async () => {
        if (!isConnected()) await connect();
        if (!initialized) {
          await initialize();
          initialized = true;
        }
      })().finally(() => { pending = undefined; });
    }
    await pending;
  }

  function unavailable(res, message) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ status: 'unavailable', database: 'not connected', message }));
  }

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (!getUri()?.trim()) {
      return unavailable(res, 'The hosted database is not configured. Set MONGODB_URI in Vercel and redeploy.');
    }
    try {
      await ensureReady();
    } catch (error) {
      // Never send database credentials or connection details to the browser.
      reportError(error);
      return unavailable(res, 'The hosted database is unavailable. Check MongoDB Atlas credentials and network access.');
    }
    return app(req, res);
  };
}

module.exports = createVercelHandler({
  app,
  connect: () => connectDB({ maxPoolSize: 5 }),
  isConnected: () => mongoose.connection.readyState === 1,
  initialize: () => Promise.all([Account.init(), Tutor.init()]),
  getUri: () => process.env.MONGODB_URI,
  reportError: error => console.error('Tutorly database unavailable:', error?.name || 'Error')
});
module.exports.createVercelHandler = createVercelHandler;
