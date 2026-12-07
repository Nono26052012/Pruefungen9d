// Verschlüsselt die App-Daten (app-data-JSON) für die Web-Version mit dem ÖFFENTLICHEN Schlüssel.
// Entschlüsseln kann nur die Web-App mit dem privaten Schlüssel, den nur Mitglieder der Klasse aus Firebase lesen dürfen.
// Aufruf: node 9d/tools/verschluesseln.mjs <eingabe.json> <ausgabe.enc>
// Format (Base64): Länge des verpackten Schlüssels (2 Byte) | RSA-OAEP(SHA-256)-verpackter AES-256-Schlüssel | IV (12 Byte) | AES-GCM-Geheimtext mit Tag
import { createCipheriv, randomBytes, publicEncrypt, constants } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const [inp, out] = process.argv.slice(2);
const pub = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'oeffentlicher-schluessel.pem'), 'utf8');
const text = readFileSync(inp, 'utf8'); JSON.parse(text);
const aes = randomBytes(32), iv = randomBytes(12);
const wrapped = publicEncrypt({ key: pub, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, aes);
const c = createCipheriv('aes-256-gcm', aes, iv);
const enc = Buffer.concat([c.update(text, 'utf8'), c.final(), c.getAuthTag()]);
const len = Buffer.alloc(2); len.writeUInt16BE(wrapped.length);
writeFileSync(out, Buffer.concat([len, wrapped, iv, enc]).toString('base64'));
console.log('ok', out, text.length, 'Zeichen');
