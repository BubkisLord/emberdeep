'use strict';
const { isPublic } = require('../js/join-code.js');
const configured = process.env.PUBLIC_IPV4;
if (configured && !isPublic(configured)) throw Error('PUBLIC_IPV4 must be a public IPv4 address.');

module.exports = async function publicIP(local) {
  if (configured) return configured;
  if (isPublic(local)) return local;
  const response = await fetch('https://api.ipify.org', {
    signal: AbortSignal.timeout(5000), redirect: 'error'
  });
  if (!response.ok) throw Error('IPv4 lookup failed.');
  const ip = (await response.text()).trim();
  if (!isPublic(ip)) throw Error('Invalid public IPv4 response.');
  return ip;
};
