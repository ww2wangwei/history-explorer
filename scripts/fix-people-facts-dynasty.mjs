// scripts/sync-people-facts-dynasty.mjs — Sync 所属朝代/文明 fact value to match each person's eraIds (Chinese display names)
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const eras = JSON.parse(fs.readFileSync('src/data/eras.json', 'utf8'));
const eraMap = Object.fromEntries(eras.map(e => [e.id, e.name]));

let fixed = 0;
for (const p of data) {
  for (const f of (p.facts || [])) {
    if (typeof f !== 'object' || !f.label || !f.label.includes('朝代')) continue;
    const displayNames = p.eraIds.map(eid => eraMap[eid]).filter(Boolean);
    const newVal = displayNames.join('、');
    if (newVal !== f.value) {
      console.log(`  ${p.name}: ${f.value} → ${newVal}`);
      f.value = newVal;
      fixed++;
    }
  }
}

console.log(`Fixed: ${fixed}`);
fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');