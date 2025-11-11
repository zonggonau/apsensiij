#!/usr/bin/env node

/**
 * Script to generate a secure NEXTAUTH_SECRET
 * 
 * Usage: node generate-secret.js
 */

const crypto = require('crypto');

// Generate a 32-byte random string encoded in base64
const secret = crypto.randomBytes(32).toString('base64');

console.log('\n✅ Generated secure NEXTAUTH_SECRET:\n');
console.log(secret);
console.log('\n📋 Add this to your .env file:');
console.log(`NEXTAUTH_SECRET="${secret}"`);
console.log('\n⚠️  IMPORTANT: After updating NEXTAUTH_SECRET, clear your browser cookies');
console.log('   or use incognito mode to avoid JWT decryption errors.\n');
