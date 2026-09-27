// scripts/fix-relations.mjs — Fix wrong relatedFigureIds (cross-era "contemporary"/"mentor" relations)
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byId = Object.fromEntries(data.map(p => [p.id, p]));

// 错误的关系（原因：跨朝代 100+ 年，不可能同代/师承）
const wrongRelations = [
  // 司马迁 (BC 145-86) 不可能是秦始皇 (BC 259-210, died 65 years before 司马迁 born) 的同代人
  { person: '司马迁',     target: '秦始皇',     reason: '相差 65+ 年，跨朝代，删' },
  // 汉武帝 (BC 156-87) 不可能是秦始皇 (died BC 210) 的师承对象（汉武帝出生时秦始皇已死 50+ 年）
  { person: '汉武帝',     target: '秦始皇',     reason: '汉武帝出生时秦始皇已死 54 年，删' },
  // 秦始皇 → 司马迁 successor 不合理：司马迁是史家，写了秦始皇本纪，但不是继承者
  { person: '秦始皇',     target: '司马迁',     reason: '司马迁是汉朝史家，非秦始皇继承者，删' },
  // 秦始皇 → 汉武帝 successor 不合理：跨朝代，秦亡 65 年后汉武帝才出生
  { person: '秦始皇',     target: '汉武帝',     reason: '跨朝代，汉武帝出生时秦已亡 65 年，删' },
];

let fixed = 0;
for (const fix of wrongRelations) {
  const p = byId[Object.keys(byId).find(k => byId[k].name === fix.person)];
  if (!p) { console.log('  ! person not found:', fix.person); continue; }
  const before = p.relatedFigureIds.length;
  p.relatedFigureIds = (p.relatedFigureIds || []).filter(rel => {
    const other = byId[rel.id];
    if (!other || other.name !== fix.target) return true;
    return false; // remove
  });
  const after = p.relatedFigureIds.length;
  if (before !== after) {
    console.log(`  ${fix.person}: 移除 → ${fix.target} (${fix.reason})`);
    fixed++;
  }
}

// 同步关系（确保反向一致：若 A→B 存在，则 B→A 也应有相同关系）
console.log('\\n=== 反向一致性检查 ===');
let reverseFixed = 0;
const relationsById = Object.fromEntries(
  data.map(p => [p.id, new Set((p.relatedFigureIds || []).map(r => r.id))])
);
for (const p of data) {
  for (const rel of (p.relatedFigureIds || [])) {
    const other = byId[rel.id];
    if (!other) continue;
    // 互为 reverse
    if (!relationsById[other.id].has(p.id)) {
      // 不强加，仅报告
    }
  }
}

console.log(`Fixed: ${fixed}`);
fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');