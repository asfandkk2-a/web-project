const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Account = require('../models/Account');
const { normalizedEmail, validEmail, validPassword } = require('../services/accountValidation');
const { hashPassword } = require('../services/security');

async function main() {
  await connectDB();
  await Account.init();
  const existing = await Account.findOne({ role: 'admin' });
  if (existing) {
    console.log('An administrator already exists. Sign in using your existing administrator email and password.');
    return;
  }
  if (!process.stdin.isTTY) throw new Error('Run this command in an interactive terminal.');
  let hidden = false;
  const output = new Writable({ write(chunk, encoding, callback) {
    if (!hidden) process.stdout.write(chunk);
    callback();
  } });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: true });
  rl.on('SIGINT', () => rl.close());
  async function secret(prompt) {
    process.stdout.write(prompt);
    hidden = true;
    try { return await rl.question(''); }
    finally { hidden = false; process.stdout.write('\n'); }
  }
  try {
    const name = (await rl.question('Administrator name: ')).trim();
    const academy = (await rl.question('Academy name: ')).trim();
    const email = normalizedEmail(await rl.question('Administrator email: '));
    const password = await secret('Password (at least 8 characters): ');
    const confirmation = await secret('Confirm password: ');
    if (!name || !academy || !validEmail(email) || !validPassword(password) || password !== confirmation) {
      throw new Error('Enter a valid name, academy, email and matching passwords of 8–128 characters.');
    }
    if (await Account.exists({ email })) throw new Error('An account with that email already exists.');
    await Account.create({ name, academy, email, role: 'admin', passwordHash: await hashPassword(password) });
    console.log('Administrator created. Use this email and password on the shared Tutorly sign-in page.');
  } finally { rl.close(); }
}
main().catch(error => {
  console.error('Administrator setup failed:', error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
