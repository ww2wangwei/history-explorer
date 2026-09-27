// scripts/enrich-tang-relations.mjs — Add legitimate Tang-era relations to enrich graph
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byId = Object.fromEntries(data.map(p => [p.id, p]));

// 新增关系（基于时代一致性 + 历史合理性）
const additions = [
  // 武则天 (624-705) ↔ 魏徵 (580-643)：重叠 19 年，武则天入宫时魏徵仍在世
  { from: '武则天', to: '魏徵', type: 'contemporary' },
  // 王维 (701-761) ↔ 杜甫 (712-770)：重叠 49 年，盛唐诗人同期
  { from: '王维', to: '杜甫', type: 'contemporary' },
  { from: '杜甫', to: '王维', type: 'contemporary' },
  // 白居易 (772-846) 作为晚唐诗人，承袭李杜传统
  { from: '白居易', to: '李白', type: 'successor' },
  { from: '白居易', to: '杜甫', type: 'successor' },
];

let added = 0;
for (const add of additions) {
  const p = data.find(x => x.name === add.from);
  if (!p) { console.log('  ! person not found:', add.from); continue; }
  const other = byId[Object.keys(byId).find(k => byId[k].name === add.to)];
  if (!other) { console.log('  ! target not found:', add.to); continue; }
  if (!p.relatedFigureIds) p.relatedFigureIds = [];
  // Skip if already exists
  if (p.relatedFigureIds.some(r => r.id === other.id)) {
    console.log(`  - skip (exists): ${add.from} → ${add.to}`);
    continue;
  }
  p.relatedFigureIds.push({ id: other.id, type: add.type });
  console.log(`  + add: ${add.from} → ${add.to} [${add.type}]`);
  added++;
}

console.log(`\nAdded: ${added}`);

// 同步事实值
for (const p of data) {
  const f = p.facts?.find(x => x.label === '主要关系');
  if (!f) continue;
  const n = (p.relatedFigureIds || []).length;
  f.value = `${n} 位关联人物`;
}

fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');