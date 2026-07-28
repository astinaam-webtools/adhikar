#!/usr/bin/env node
/**
 * Dev-only: generate src/db/seedData.ts from curated JSON.
 *
 * Usage: node scripts/generate-seed.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LAWS_PATH = path.join(ROOT, 'data', 'curated', 'laws.json');
const CONTACTS_PATH = path.join(ROOT, 'data', 'curated', 'contacts.json');
const OUT_PATH = path.join(ROOT, 'src', 'db', 'seedData.ts');

const LAW_CATEGORIES = new Set([
  'arrest',
  'remand',
  'constitutional',
  'cyber',
  'general',
]);

function assertArray(value, label) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be a JSON array`);
  }
}

function tsString(value) {
  return JSON.stringify(value ?? '');
}

function renderLaw(law) {
  const lines = [
    '  {',
    `    act_name: ${tsString(law.act_name)},`,
    `    section: ${tsString(law.section)},`,
    `    title_bn: ${tsString(law.title_bn)},`,
    `    content_bn: ${tsString(law.content_bn)},`,
    `    keywords: ${tsString(law.keywords)},`,
    `    category: ${tsString(law.category || 'general')},`,
  ];

  if (Array.isArray(law.rights_takeaways) && law.rights_takeaways.length > 0) {
    lines.push('    rights_takeaways: [');
    for (const item of law.rights_takeaways) {
      lines.push(`      ${tsString(item)},`);
    }
    lines.push('    ],');
  }

  lines.push('  },');
  return lines.join('\n');
}

function renderContact(contact) {
  return [
    '  {',
    `    name: ${tsString(contact.name)},`,
    `    phone: ${tsString(contact.phone)},`,
    `    is_primary: ${contact.is_primary ? 'true' : 'false'},`,
    '  },',
  ].join('\n');
}

function validateLaws(laws) {
  for (const [i, law] of laws.entries()) {
    for (const key of ['act_name', 'section', 'title_bn', 'content_bn', 'keywords']) {
      if (typeof law[key] !== 'string' || !law[key].trim()) {
        throw new Error(`laws[${i}].${key} must be a non-empty string`);
      }
    }
    const category = law.category || 'general';
    if (!LAW_CATEGORIES.has(category)) {
      throw new Error(
        `laws[${i}].category must be one of ${[...LAW_CATEGORIES].join('|')} (got ${JSON.stringify(category)})`
      );
    }
    if (law.rights_takeaways != null) {
      if (!Array.isArray(law.rights_takeaways) || law.rights_takeaways.some((t) => typeof t !== 'string')) {
        throw new Error(`laws[${i}].rights_takeaways must be an array of strings when present`);
      }
    }
  }
}

function validateContacts(contacts) {
  for (const [i, contact] of contacts.entries()) {
    if (typeof contact.name !== 'string' || !contact.name.trim()) {
      throw new Error(`contacts[${i}].name must be a non-empty string`);
    }
    if (typeof contact.phone !== 'string' || !contact.phone.trim()) {
      throw new Error(`contacts[${i}].phone must be a non-empty string`);
    }
    if (typeof contact.is_primary !== 'boolean') {
      throw new Error(`contacts[${i}].is_primary must be a boolean`);
    }
  }
}

function main() {
  const laws = JSON.parse(fs.readFileSync(LAWS_PATH, 'utf8'));
  const contacts = JSON.parse(fs.readFileSync(CONTACTS_PATH, 'utf8'));
  assertArray(laws, 'laws.json');
  assertArray(contacts, 'contacts.json');
  validateLaws(laws);
  validateContacts(contacts);

  const banner = `/**
 * GENERATED FILE — do not hand-edit law entries.
 *
 * Source of truth: data/curated/laws.json (+ contacts.json)
 * Regenerate with: npm run laws:generate
 * Fetch raw statute text with: npm run laws:fetch
 */
`;

  const body = `${banner}import { Law, EmergencyContact } from '../types';

export const SEED_LAWS: Omit<Law, 'id'>[] = [
${laws.map(renderLaw).join('\n')}
];

export const SEED_CONTACTS: Omit<EmergencyContact, 'id'>[] = [
${contacts.map(renderContact).join('\n')}
];
`;

  fs.writeFileSync(OUT_PATH, body, 'utf8');
  console.log(`[laws:generate] wrote ${laws.length} laws + ${contacts.length} contacts → ${path.relative(ROOT, OUT_PATH)}`);
}

main();
