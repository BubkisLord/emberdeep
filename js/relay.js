// The browser and the Node server agree on the default port for direct connections.
'use strict';
const Relay = (() => {
  const port = 5000;
  function parseIPv4(ip) {
    if (typeof ip !== 'string') return null;
    const octets = ip.split('.');
    if (octets.length !== 4 || octets.some(s => !/^(0|[1-9][0-9]{0,2})$/.test(s) || Number(s) > 255)) {
      return null;
    }
    return octets.reduce((n, s) => n * 256 + Number(s), 0);
  }
  function resolve(address, secure) {
    // Allow an origin or the relay itself. Never take credentials or connection parameters from an invite.
    const parts = /^(?:(https?|wss?):\/\/)?(\[[\da-f:.]+\]|[\w.-]+)(?::(\d+))?(?:\/relay)?\/?$/i.exec(
      String(address || '').trim(),
    );
    const invalid = 'Enter an IP address, host:port or a WebSocket URL.';
    if (!parts) throw Error(invalid);
    const [, protocol, host, number] = parts;
    if (!protocol && !number && !/[.:]/.test(host) && host.toLowerCase() !== 'localhost') throw Error(invalid);
    const scheme = protocol ? protocol.toLowerCase().replace('http', 'ws') : secure ? 'wss' : 'ws';
    if (secure && scheme !== 'wss') throw Error('Use a wss:// or https:// address on a secure page.');

    // An explicit scheme without a port uses the normal web port, e.g. 443 for an ngrok HTTPS link.
    const targetPort = number || (protocol ? '' : port);
    let url;
    try {
      url = new URL(scheme + '://' + host + (targetPort ? ':' + targetPort : '') + '/relay');
    } catch {
      throw Error(invalid);
    }
    if (url.port === '0' || (/^[\d.]+$/.test(host) && parseIPv4(host) === null)) throw Error(invalid);
    return url;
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
  return Object.freeze({ port, resolve, isPublic });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Relay;
