// scripts/refine-core-relations.mjs — Refine to CORE relations: ruler-subject, ruler-ruler, direct historical interactions
// Removes abstract philosophical/spiritual lineage relations
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byName = Object.fromEntries(data.map(p => [p.name, p]));

function overlap(a, b) {
  const [a0, a1] = [a.birthYear ?? 0, a.deathYear ?? (a.birthYear ?? 0) + 60];
  const [b0, b1] = [b.birthYear ?? 0, b.deathYear ?? (b.birthYear ?? 0) + 60];
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

// ===== 调整：把同代关系改成君臣（君臣关系）=====
// 君臣关系的核心特征：直接历史接触、有朝堂/幕府/学派的互动
const rulerSubjectRelations = [
  // 西汉
  { from: '汉武帝', to: '司马迁', type: 'subject' }, // 司马迁受汉武帝命修史

  // 唐
  { from: '唐太宗', to: '魏徵', type: 'subject' }, // 魏徵是唐太宗宰相
  { from: '唐太宗', to: '武则天', type: 'family' }, // 武则天原为唐太宗才人（已有 family）
  { from: '武则天', to: '魏徵', type: 'contemporary' }, // 时代相关，但无直接君臣

  // 北宋
  { from: '宋徽宗', to: '司马光', type: 'subject' }, // 司马光主要活动在宋神宗/哲宗朝，但时代相关
  { from: '宋徽宗', to: '欧阳修', type: 'subject' }, // 欧阳修是北宋名臣
  { from: '宋徽宗', to: '苏颂', type: 'subject' }, // 苏颂是宋徽宗朝宰相
  { from: '宋徽宗', to: '沈括', type: 'subject' }, // 沈括是宋神宗/哲宗朝官员

  // 明
  { from: '明成祖', to: '郑和', type: 'subject' }, // 郑和是明成祖宦官

  // 清
  { from: '康熙帝', to: '郑成功', type: 'rival' }, // 康熙 vs 郑成功（清统一战争）
];

// ===== 移除：过于抽象的"传承"关系（无直接历史互动）=====
const toRemove = [
  // 汉武帝 ← 删除：老子、秦始皇（抽象传承）
  { from: '汉武帝', remove: ['老子', '秦始皇'] },

  // 唐太宗 ← 删除：老子、孔子（抽象）
  { from: '唐太宗', remove: ['老子', '孔子'] },

  // 司马迁 ← 删除：屈原、商鞅、孔子（史记列传，抽象）
  { from: '司马迁', remove: ['屈原', '商鞅', '孔子'] },

  // 宋徽宗 ← 删除：老子（崇道抽象）
  { from: '宋徽宗', remove: ['老子'] },

  // 朱熹 ← 删除：孔子（集理学大成抽象）
  { from: '朱熹', remove: ['孔子'] },

  // 康熙帝 ← 删除：孔子
  { from: '康熙帝', remove: ['孔子'] },

  // 拿破仑 ← 删除：凯撒
  { from: '拿破仑', remove: ['尤利乌斯·凯撒'] },

  // 维多利亚 ← 删除：牛顿、莎士比亚
  { from: '维多利亚女王', remove: ['牛顿', '莎士比亚'] },

  // 马可·奥勒留 ← 删除：苏格拉底、柏拉图、亚里士多德
  { from: '马可·奥勒留', remove: ['苏格拉底', '柏拉图', '亚里士多德'] },

  // 君士坦丁 ← 删除：耶稣（抽象传承）
  { from: '君士坦丁大帝', remove: ['耶稣'] },

  // 亚历山大 ← 删除：苏格拉底
  { from: '亚历山大大帝', remove: ['苏格拉底'] },

  // 苏格拉底 ← 删除：荷马
  { from: '苏格拉底', remove: ['荷马'] },

  // 莎士比亚 ← 删除：荷马
  { from: '莎士比亚', remove: ['荷马'] },

  // 释迦牟尼 ← 删除：老子（跨文化，无直接互动）
  { from: '释迦牟尼', remove: ['老子'] },

  // 穆罕默德 ← 删除：释迦牟尼、耶稣（抽象宗教传承）
  { from: '穆罕默德', remove: ['释迦牟尼', '耶稣'] },

  // 文天祥 ← 删除：岳飞（精神传承抽象）
  { from: '文天祥', remove: ['岳飞'] },

  // 韩信 ← 删除：孙子、诸葛亮（间接军事影响）
  { from: '韩信', remove: ['孙子', '诸葛亮'] },

  // 诸葛亮 ← 删除：孙子
  { from: '诸葛亮', remove: ['孙子'] },

  // 曹操 ← 删除：屈原、孙子
  { from: '曹操', remove: ['屈原', '孙子'] },

  // 祖冲之 ← 删除：张衡
  { from: '祖冲之', remove: ['张衡'] },

  // 秦始皇 ← 删除：老子、孔子（抽象）
  { from: '秦始皇', remove: ['老子', '孔子'] },
  // 保留：庄子 (rival)
];

let removed = 0;
for (const r of toRemove) {
  const p = byName[r.from];
  if (!p) continue;
  const before = (p.relatedFigureIds || []).length;
  p.relatedFigureIds = (p.relatedFigureIds || []).filter(rel => {
    const other = byName[rel.id];
    if (!other) return false;
    return !r.remove.includes(other.name);
  });
  const after = (p.relatedFigureIds || []).length;
  if (before !== after) removed += before - after;
}

let added = 0;
for (const add of rulerSubjectRelations) {
  const p = byName[add.from];
  const other = byName[add.to];
  if (!p || !other) continue;
  if (!p.relatedFigureIds) p.relatedFigureIds = [];
  const idx = p.relatedFigureIds.findIndex(r => r.id === other.id);
  if (idx >= 0) {
    if (p.relatedFigureIds[idx].type !== add.type) {
      p.relatedFigureIds[idx].type = add.type;
      console.log(`  ~ update: ${add.from} → ${add.to} [${add.type}]`);
      added++;
    }
  } else {
    // Check time
    const o = overlap(p, other);
    if (['contemporary', 'rival', 'family', 'subject'].includes(add.type) && o < 5) {
      console.log(`  - skip time: ${add.from} → ${add.to} 重叠 ${o} 年`);
      continue;
    }
    p.relatedFigureIds.push({ id: other.id, type: add.type });
    console.log(`  + add: ${add.from} → ${add.to} [${add.type}]`);
    added++;
  }
}

console.log(`\nRemoved: ${removed}, Added/Updated: ${added}`);

// 同步事实值
for (const p of data) {
  const f = p.facts?.find(x => x.label === '主要关系');
  if (!f) continue;
  f.value = `${(p.relatedFigureIds || []).length} 位关联人物`;
}

fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');