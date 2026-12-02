const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('invalid-login-attempt', SALT_ROUNDS);

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function comparePassword(plainPassword, hashedPassword) {
  const hash = hashedPassword || DUMMY_PASSWORD_HASH;
  return bcrypt.compare(plainPassword, hash);
}

module.exports = {
  SALT_ROUNDS,
  DUMMY_PASSWORD_HASH,
  hashPassword,
  comparePassword,
};
