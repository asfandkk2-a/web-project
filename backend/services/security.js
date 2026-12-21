const { randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const derive = promisify(scrypt);
const digest = value => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(32).toString('base64url');
async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + (await derive(password, salt, 64)).toString('hex');
}
async function verifyPassword(password, encoded) {
  if (typeof password !== 'string' || password.length > 128 || !encoded) return false;
  const [salt, hash] = encoded.split(':');
  if (!salt || !hash) return false;
  const actual = await derive(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}
module.exports = { digest, randomToken, hashPassword, verifyPassword };
