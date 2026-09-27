// scripts/fix-relations-time.mjs — Comprehensive fix of wrong relatedFigureIds
// Strategy: Remove relations where the two people have <5 years lifespan overlap
// (truly impossible to be contemporary/rival/family)
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byId = Object.fromEntries(data.map(p => [p.id, p]));

// 仅检查需要同期/同代的关系类型
const TIME_STRICT_TYPES = new Set(['contemporary', 'rival', 'family']);

function yearsAlive(p) {
  return [p.birthYear ?? 0, p.deathYear ?? (p.birthYear ?? 0) + 60];
}

function overlap(a, b) {
  const [a0, a1] = a;
  const [b0, b1] = b;
  const start = Math.max(a0, b0);
  const end = Math.min(a1, b1);
  return Math.max(0, end - start);
}

let fixed = 0;
for (const p of data) {
  const before = p.relatedFigureIds?.length ?? 0;
  p.relatedFigureIds = (p.relatedFigureIds || []).filter(rel => {
    const other = byId[rel.id];
    if (!other) return false; // dangling
    if (!TIME_STRICT_TYPES.has(rel.type)) return true; // keep mentor/successor
    if (p.birthYear === undefined || other.birthYear === undefined) return true; // skip if no dates
    const overlapYears = overlap(yearsAlive(p), yearsAlive(other));
    if (overlapYears < 5) {
      console.log(`  ✗ 删除 ${p.name} → ${other.name} [${rel.type}] (重叠 ${overlapYears} 年, ${p.birthYear}–${p.deathYear} ↔ ${other.birthYear}–${other.deathYear})`);
      return false;
    }
    return true;
  });
  if ((p.relatedFigureIds?.length ?? 0) !== before) fixed++;
}

console.log(`\nFixed: ${fixed}`);

// 同步主要关系事实值
for (const p of data) {
  const f = p.facts?.find(x => x.label === '主要关系');
  if (!f) continue;
  const n = (p.relatedFigureIds || []).length;
  f.value = `${n} 位关联人物`;
}

fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');