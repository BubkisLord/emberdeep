// IPv4 in network byte order. Seven base-32 digits cover all 32 bits.
// The port is fixed and the alphabet omits 0, 1, I and O.
'use strict';
const JoinCode = (() => {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  function parseIPv4(ip) {
    if (typeof ip !== 'string') return null;
    const octets = ip.split('.');
    if (octets.length !== 4 || octets.some(s => !/^(0|[1-9][0-9]{0,2})$/.test(s) || Number(s) > 255)) {
      return null;
    }
    return octets.reduce((n, s) => n * 256 + Number(s), 0);
  }
  function encode(ip) {
    let value = parseIPv4(ip);
    if (value === null) return null;
    let code = '';
    for (let i = 0; i < 7; i++) {
      code = alphabet[value % 32] + code;
      value = Math.floor(value / 32);
    }
    return code;
  }
  function decode(input) {
    const code = String(input).trim();
    if (!/^[a-zA-Z0-9]{7}$/.test(code)) return null;
    let value = 0;
    for (const c of code.toUpperCase()) {
      const digit = alphabet.indexOf(c);
      if (digit < 0) return null;
      value = value * 32 + digit;
    }
    if (value > 0xffffffff) return null;
    return [24, 16, 8, 0].map(shift => (value >>> shift) & 255).join('.');
  }
  // Exclude private, shared, loopback and reserved addresses from public invites.
  const excluded = [
    '0.0.0.0/8',
    '10.0.0.0/8',
    '100.64.0.0/10',
    '127.0.0.0/8',
    '169.254.0.0/16',
    '172.16.0.0/12',
    '192.0.0.0/24',
    '192.0.2.0/24',
    '192.88.99.0/24',
    '192.168.0.0/16',
    '198.18.0.0/15',
    '198.51.100.0/24',
    '203.0.113.0/24',
    '224.0.0.0/4',
    '240.0.0.0/4',
  ].map(range => {
    const [base, bits] = range.split('/');
    return [parseIPv4(base), 2 ** (32 - bits)];
  });
  function isPublic(ip) {
    const value = parseIPv4(ip);
    return value !== null && !excluded.some(([base, size]) => value >= base && value < base + size);
  }
  return Object.freeze({ port: 5000, encode, decode, isPublic });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = JoinCode;
