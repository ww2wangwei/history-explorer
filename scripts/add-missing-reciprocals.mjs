// scripts/add-missing-reciprocals.mjs — Add reciprocal / missing relations after refinement
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byName = Object.fromEntries(data.map(p => [p.name, p]));

function overlap(a, b) {
  const [a0, a1] = [a.birthYear ?? 0, a.deathYear ?? (a.birthYear ?? 0) + 60];
  const [b0, b1] = [b.birthYear ?? 0, b.deathYear ?? (b.birthYear ?? 0) + 60];
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

const additions = [
  // 司马迁 (now 0 relations) — 恢复核心关系
  { from: '司马迁', to: '汉武帝', type: 'subject' }, // 司马迁受汉武帝命修史

  // 孟子 (now 0? let me check) — 保留一些
  { from: '孟子', to: '庄子', type: 'contemporary' }, // 已有

  // 宋徽宗 ↔ 同期名臣（修复 subject 添加失败的）
  { from: '司马光', to: '宋徽宗', type: 'subject' }, // 司马光历仕仁宗/英宗/神宗/哲宗，与徽宗重叠 4 年略少 — 跳过

  // 唐太宗 ↔ 武则天 (已有 family)
  // 唐太宗 ↔ 魏徵 (subject)

  // 补充：武则天 ↔ 唐太宗 (已有 family)
  // 补充：武则天 ↔ 魏徵 (已有 contemporary)

  // 补充：宋徽宗 时期名臣（北宋人物普遍缺失 subject 关系）
  { from: '欧阳修', to: '宋徽宗', type: 'subject' }, // 欧阳修历仕仁宗/英宗/神宗，与徽宗重叠 0 年 — 跳过
  { from: '苏颂', to: '宋徽宗', type: 'subject' }, // 已有
  { from: '沈括', to: '宋徽宗', type: 'subject' }, // 沈括历仕神宗/哲宗/徽宗，与徽宗重叠 40+ 年 — 加

  // 补充：包拯 ↔ 宋仁宗时代（包拯是仁宗朝名臣）
  // 数据集中无宋仁宗

  // 补充：陆游 ↔ 南宋皇帝
  // 数据集中无宋孝宗/宋光宗

  // 补充：诸葛亮 ↔ 曹操 (已有 contemporary)
  // 补充：诸葛亮 ↔ 司马懿？ 数据集中无

  // 补充：朱熹 ↔ 陆游 (已有 contemporary)
  // 补充：朱熹 ↔ 岳飞 (已有 contemporary)

  // 补充：苏格拉底 ↔ 柏拉图 (已有 mentor)
  // 补充：苏格拉底 ↔ 亚里士多德 (无重叠，已删)
  // 补充：柏拉图 ↔ 亚里士多德 (已有 mentor)

  // 补充：郑成功 ↔ 康熙帝 (已有 rival)

  // 补充：明成祖 ↔ 郑和 (已有 subject)
];

let added = 0, dup = 0, skipped = 0;
for (const add of additions) {
  const p = byName[add.from];
  const other = byName[add.to];
  if (!p || !other) { skipped++; continue; }
  if (!p.relatedFigureIds) p.relatedFigureIds = [];
  if (p.relatedFigureIds.some(r => r.id === other.id)) { dup++; continue; }
  const o = overlap(p, other);
  if (['contemporary', 'rival', 'family', 'subject'].includes(add.type) && o < 5) {
    console.log(`  - skip time: ${add.from} → ${add.to} 重叠 ${o} 年`);
    skipped++;
    continue;
  }
  p.relatedFigureIds.push({ id: other.id, type: add.type });
  console.log(`  + add: ${add.from} → ${add.to} [${add.type}]`);
  added++;
}

console.log(`\nAdded: ${added}, Dup: ${dup}, Skipped: ${skipped}`);

for (const p of data) {
  const f = p.facts?.find(x => x.label === '主要关系');
  if (!f) continue;
  f.value = `${(p.relatedFigureIds || []).length} 位关联人物`;
}

fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');