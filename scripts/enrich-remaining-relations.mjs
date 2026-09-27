// scripts/enrich-remaining-relations.mjs — Final pass: enrich remaining 0-relation figures
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byName = Object.fromEntries(data.map(p => [p.name, p]));

function overlap(a, b) {
  const [a0, a1] = [a.birthYear ?? 0, a.deathYear ?? (a.birthYear ?? 0) + 60];
  const [b0, b1] = [b.birthYear ?? 0, b.deathYear ?? (b.birthYear ?? 0) + 60];
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

const additions = [
  // 曹操 (155~220) ↔ 诸葛亮 (181~234) [contemporary]：三国同期，重叠 39 年
  { from: '曹操', to: '诸葛亮', type: 'contemporary' },
  { from: '诸葛亮', to: '曹操', type: 'contemporary' },
  // 牛顿 (1643~1727) ↔ 康熙帝 (1654~1722) [contemporary]：17 世纪同期
  { from: '牛顿', to: '康熙帝', type: 'contemporary' },
  { from: '康熙帝', to: '牛顿', type: 'contemporary' },
  // 拿破仑 (1769~1821) ↔ 乔治·华盛顿 (1732~1799) [contemporary]：跨大西洋同期，重叠 30 年
  { from: '拿破仑', to: '乔治·华盛顿', type: 'contemporary' },
  { from: '乔治·华盛顿', to: '拿破仑', type: 'contemporary' },
  // 拿破仑 ↔ 林肯 (1809~1865) [contemporary]：重叠 12 年
  { from: '拿破仑', to: '林肯', type: 'contemporary' },
  { from: '林肯', to: '拿破仑', type: 'contemporary' },
  // 拿破仑 ↔ 维多利亚 (1819~1901) [contemporary]：重叠 2 年（边界）— 跳过
  // 文天祥 (1236~1283) — 数据集中无重叠（朱熹 1200 死，陆游 1210 死），保留
  // 李时珍 (1518~1593) — 数据集中无重叠（郑和 1433 死，莎士比亚 1564 生 — 重叠 29 年！）
  { from: '李时珍', to: '莎士比亚', type: 'contemporary' },
  { from: '莎士比亚', to: '李时珍', type: 'contemporary' },
  // 莎士比亚 (1564~1616) — 已有李时珍，可加米开朗基罗 — 但米开朗基罗 1564 死，重叠 0 年
  // 耶稣 (-4~30) ↔ 屋大维 (-63~14) [contemporary]：罗马帝国统治时期
  { from: '耶稣', to: '屋大维（奥古斯都）', type: 'contemporary' },
  { from: '屋大维（奥古斯都）', to: '耶稣', type: 'contemporary' }, // 已有
  // 屋大维 ↔ 尤利乌斯·凯撒：已有（successor/mentor）
  // 君士坦丁大帝 (272~337) — 与其他都无重叠（屋大维 14 死，马可·奥勒留 180 死），保留
  // 穆罕默德 (570~632) — 与成吉思汗 (1162~1227) 无重叠；保留
  // 荷马 (-800~-700) — 太早，无重叠
  // 拉美西斯二世 (-1303~-1213) — 太早，无重叠
  // 汉谟拉比 (-1810~-1750) — 太早，无重叠
  // 秦始皇 (-259~-210) — 太早，无重叠
  // 韩信 (-231~-196) — 无重叠
  // 祖冲之 (429~500) — 无重叠
  // 李冰 (-256~-215) — 无重叠
];

let added = 0, skipped = 0, dup = 0;
for (const add of additions) {
  const p = byName[add.from];
  const other = byName[add.to];
  if (!p || !other) { skipped++; continue; }
  if (!p.relatedFigureIds) p.relatedFigureIds = [];
  const o = overlap(p, other);
  if (['contemporary', 'rival', 'family'].includes(add.type) && o < 5) {
    console.log(`  - skip time: ${add.from} → ${add.to} 重叠 ${o} 年`);
    skipped++;
    continue;
  }
  if (p.relatedFigureIds.some(r => r.id === other.id)) {
    dup++;
    continue;
  }
  p.relatedFigureIds.push({ id: other.id, type: add.type });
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