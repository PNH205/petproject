const crypto = require('crypto');

// Bỏ 0, O, 1, I vì dễ đọc nhầm.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generate() {
  const chars = Array.from({ length: 6 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]);
  return `PS-${chars.join('')}`;
}

module.exports = { generate };
