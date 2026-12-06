// Fails when a dictionary key exists in French without English (or the reverse), or when the {placeholders} differ.
// Usage: node e2e/support/i18n-parity.mjs
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../lib/i18n/messages.ts", import.meta.url), "utf8");
const start = source.indexOf("const fr = {");
const enStart = source.indexOf("const en: Messages = {");
if (start < 0 || enStart < 0) throw new Error("Structure de messages.ts inattendue.");

function entries(block) {
  const map = new Map();
  for (const match of block.matchAll(/^\s*"([^"]+)":\s*("(?:[^"\\]|\\.)*")\s*,?\s*$/gm)) {
    if (map.has(match[1])) throw new Error(`Clé en double : ${match[1]}`);
    map.set(match[1], JSON.parse(match[2]));
  }
  return map;
}

const fr = entries(source.slice(start, enStart));
const en = entries(source.slice(enStart));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const problems = [];

for (const [key, value] of fr) {
  if (!en.has(key)) problems.push(`Manque en anglais : ${key}`);
  else if (placeholders(value) !== placeholders(en.get(key))) problems.push(`Paramètres différents : ${key}`);
  if (value.trim() === "") problems.push(`Texte français vide : ${key}`);
}
for (const [key, value] of en) {
  if (!fr.has(key)) problems.push(`Manque en français : ${key}`);
  if (value.trim() === "") problems.push(`Texte anglais vide : ${key}`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Dictionnaires alignés : ${fr.size} clés en français et en anglais.`);
