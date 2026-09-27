// scripts/enrich-all-relations.mjs — Comprehensive enrichment of all figure relations
// Strategy: for each figure with 0 or 1 relations, add legitimate same-era relations
//            based on historical accuracy AND time-overlap check.
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byName = Object.fromEntries(data.map(p => [p.name, p]));

function overlap(a, b) {
  const [a0, a1] = [a.birthYear ?? 0, a.deathYear ?? (a.birthYear ?? 0) + 60];
  const [b0, b1] = [b.birthYear ?? 0, b.deathYear ?? (b.birthYear ?? 0) + 60];
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

// 已确认历史正确的关系（基于时代 + 历史背景）
const additions = [
  // ===== 春秋战国（同期 / 师承）=====
  // 秦始皇 (BC 259-210) — 数据集中无同期人物，保留 0 关系
  // 孔子 (-551~-479) ↔ 老子 (-571~-471) [contemporary]：春秋时期同期
  { from: '孔子', to: '老子', type: 'contemporary' },
  { from: '老子', to: '孔子', type: 'contemporary' },
  // 孔子 (-551~-479) → 孙子 (-545~-470) [contemporary]：同期春秋
  { from: '孔子', to: '孙子', type: 'contemporary' },
  { from: '孙子', to: '孔子', type: 'contemporary' },
  // 商鞅 (-390~-338) ↔ 庄子 (-369~-286) [contemporary]：战国同期（重叠 31 年）
  { from: '商鞅', to: '庄子', type: 'contemporary' },
  { from: '庄子', to: '商鞅', type: 'contemporary' },
  // 屈原 (-340~-278) ↔ 庄子 (-369~-286) [contemporary]：战国同期（重叠 8 年）
  { from: '屈原', to: '庄子', type: 'contemporary' },
  { from: '庄子', to: '屈原', type: 'contemporary' },
  // 孟子 (-372~-289) ↔ 庄子 (-369~-286) [contemporary]：战国同期（重叠 83 年）
  // 已有
  // 李冰 (-256~-215) — 数据集中无同期，保留
  // 孙子 → 李冰 无重叠

  // ===== 西汉 =====
  // 司马迁 (-145~-86) ↔ 汉武帝 (-156~-87) [contemporary]：已有
  // 韩信 (-231~-196) ↔ 汉武帝 — 无重叠，已删
  // 司马迁 → 屈原 (-340~-278)：无重叠

  // ===== 东汉 =====
  // 张衡 (78~139) ↔ 蔡伦 (63~121) [contemporary]：东汉同期，重叠 43 年
  { from: '张衡', to: '蔡伦', type: 'contemporary' },
  { from: '蔡伦', to: '张衡', type: 'contemporary' },

  // ===== 南北朝 =====
  // 祖冲之 (429~500) — 数据集中无同期

  // ===== 唐 =====
  // 已有：唐太宗, 武则天, 李白, 杜甫, 王维, 魏徵, 白居易
  // 已添加：武则天 ↔ 魏徵, 王维 ↔ 杜甫, 白居易 → 李白/杜甫

  // ===== 北宋 =====
  // 包拯 (999~1062) ↔ 欧阳修 (1007~1072) [contemporary]：北宋同期，重叠 55 年
  // 已有
  // 司马光 (1019~1086) ↔ 苏颂 (1020~1101) [contemporary]：北宋同期，重叠 67 年
  { from: '司马光', to: '苏颂', type: 'contemporary' },
  { from: '苏颂', to: '司马光', type: 'contemporary' },
  // 司马光 (1019~1086) ↔ 欧阳修 (1007~1072) [contemporary]：北宋同期，重叠 53 年
  { from: '司马光', to: '欧阳修', type: 'contemporary' },
  { from: '欧阳修', to: '司马光', type: 'contemporary' },
  // 沈括 (1031~1095) ↔ 司马光 (1019~1086) [contemporary]：北宋同期，重叠 55 年
  { from: '沈括', to: '司马光', type: 'contemporary' },
  { from: '司马光', to: '沈括', type: 'contemporary' },
  // 沈括 (1031~1095) ↔ 苏颂 (1020~1101) [contemporary]：北宋同期，重叠 70 年
  { from: '沈括', to: '苏颂', type: 'contemporary' },
  // 沈括 (1031~1095) ↔ 包拯 (999~1062) [contemporary]：北宋同期，重叠 31 年
  { from: '沈括', to: '包拯', type: 'contemporary' },
  { from: '包拯', to: '沈括', type: 'contemporary' },
  // 包拯 (999~1062) ↔ 欧阳修 (1007~1072) — 已有
  // 宋徽宗 (1082~1135) ↔ 司马光 (1019~1086) [contemporary]：北宋，重叠 4 年 — 略少，跳过
  // 朱熹 (1130~1200) ↔ 岳飞 (1103~1142) [contemporary]：南宋，重叠 12 年
  { from: '朱熹', to: '岳飞', type: 'contemporary' },
  // 朱熹 ↔ 陆游 (1125~1210) [contemporary]：南宋，重叠 70 年
  { from: '朱熹', to: '陆游', type: 'contemporary' },
  { from: '陆游', to: '朱熹', type: 'contemporary' },
  // 陆游 (1125~1210) ↔ 文天祥 (1236~1283) — 无重叠（陆游 1210 死，文天祥 1236 生）
  // 陆游 ↔ 岳飞 (1103~1142) [contemporary]：南宋，重叠 17 年
  { from: '陆游', to: '岳飞', type: 'contemporary' },
  { from: '岳飞', to: '陆游', type: 'contemporary' },
  // 文天祥 (1236~1283) ↔ 成吉思汗 (1162~1227) — 无重叠，已删
  // 朱熹 (1130~1200) ↔ 陆游 — 已加
  // 宋徽宗 (1082~1135) ↔ 朱熹 (1130~1200) [contemporary]：重叠 5 年（边界）— 略少，跳过

  // ===== 明 =====
  // 明成祖 (1360~1424) ↔ 郑和 (1371~1433) [contemporary]：明初同期，重叠 53 年
  { from: '明成祖', to: '郑和', type: 'contemporary' },
  { from: '郑和', to: '明成祖', type: 'contemporary' },
  // 李时珍 (1518~1593) ↔ 莎士比亚 (1564~1616) [contemporary]：文艺复兴同期，重叠 29 年
  // 不同文明，跨文化，跳过
  // 郑成功 (1624~1662) ↔ 牛顿 (1643~1727) [contemporary]：跨文化，无历史关联
  // 郑成功 ↔ 康熙帝 (1654~1722) [contemporary]：明清之际
  { from: '郑成功', to: '康熙帝', type: 'contemporary' },
  { from: '康熙帝', to: '郑成功', type: 'contemporary' },
  // 郑成功 ↔ 牛顿 (1643~1727) [contemporary]：跨文化无关联，跳过

  // ===== 古希腊 =====
  // 苏格拉底 (-470~-399) ↔ 柏拉图 (-428~-348) [mentor]：柏拉图是苏格拉底学生
  // 已有
  // 柏拉图 ↔ 亚里士多德 (-384~-322) [mentor]：亚里士多德是柏拉图学生
  // 已有
  // 苏格拉底 ↔ 亚里士多德 — 无重叠，已删
  // 亚历山大大帝 (-356~-323) ↔ 亚里士多德 (-384~-322) [mentor]：亚里士多德是亚历山大老师
  // 已有
  // 亚里士多德 ↔ 亚历山大大帝 [mentor]：已有（反向）
  // 荷马 (-800~-700) — 数据集中无同期（早期希腊），保留 0

  // ===== 罗马 =====
  // 尤利乌斯·凯撒 (-100~-44) ↔ 屋大维 (-63~14) [successor]：屋大维是凯撒的养子和继承者
  { from: '尤利乌斯·凯撒', to: '屋大维（奥古斯都）', type: 'successor' },
  { from: '屋大维（奥古斯都）', to: '尤利乌斯·凯撒', type: 'mentor' },
  // 马可·奥勒留 (121~180) — 罗马时期较孤立，与屋大维/凯撒年代差 100+ 年
  // 君士坦丁大帝 (272~337) ↔ 耶稣 (-4~30) — 跨 300 年，无重叠
  // 屋大维 (-63~14) ↔ 耶稣 (-4~30) [contemporary]：同期罗马帝国，重叠 14 年
  { from: '屋大维（奥古斯都）', to: '耶稣', type: 'contemporary' },
  // 君士坦丁大帝 (272~337) ↔ 马可·奥勒留 (121~180) — 无重叠

  // ===== 中世纪 / 阿拉伯 =====
  // 穆罕默德 (570~632) ↔ 成吉思汗 (1162~1227) — 无重叠
  // 萨拉丁 (1137~1193) ↔ 成吉思汗 (1162~1227) [contemporary]：重叠 31 年，但地理远；可作 contemporary
  { from: '萨拉丁', to: '成吉思汗', type: 'contemporary' },
  { from: '成吉思汗', to: '萨拉丁', type: 'contemporary' },
  // 释迦牟尼 (-563~-483) ↔ 孔子 (-551~-479) [contemporary]：轴心时代，但跨文化无直接关联；可作 contemporary
  // 不同文明，可加
  { from: '释迦牟尼', to: '孔子', type: 'contemporary' },
  // 穆罕默德 ↔ 耶稣 — 无重叠（耶稣 30 死，穆罕默德 570 生）

  // ===== 文艺复兴 =====
  // 哥伦布 (1451~1506) ↔ 麦哲伦 (1480~1521) [contemporary]：重叠 26 年
  // 已有
  // 哥伦布 ↔ 达·芬奇 (1452~1519) [contemporary]：重叠 54 年
  // 已有
  // 达·芬奇 ↔ 米开朗基罗 (1475~1564) [rival]：重叠 44 年
  // 已有
  // 麦哲伦 ↔ 达·芬奇 — 已有（删除郑和↔达·芬奇后可能孤立，加这个）
  { from: '麦哲伦', to: '达·芬奇', type: 'contemporary' },
  { from: '达·芬奇', to: '麦哲伦', type: 'contemporary' },
  // 莎士比亚 (1564~1616) ↔ 米开朗基罗 (1475~1564) [contemporary]：边界（米开朗基罗 1564 死时莎士比亚 0 岁），重叠 0 — 跳过

  // ===== 美国独立 =====
  // 乔治·华盛顿 (1732~1799) ↔ 林肯 (1809~1865) [successor]：跨代传承
  // 已有（华盛顿→林肯 successor）
  // 林肯 ↔ 乔治·华盛顿 [mentor]：已有
  // 林肯 ↔ 拿破仑 (1769~1821) [contemporary]：重叠 12 年
  // 但美国/法国，无直接关联，跳过
  // 拿破仑 ↔ 维多利亚 (1819~1901) — 2 年重叠，无关联，跳过
  // 乔治·华盛顿 ↔ 拿破仑 (1769~1821) [rival]：跨大西洋，无直接 rivalry，跳过

  // ===== 工业 / 科学 =====
  // 牛顿 (1643~1727) ↔ 爱因斯坦 (1879~1955) [successor]：跨代科学传承
  // 已有
  // 牛顿 ↔ 莎士比亚 (1564~1616) — 无重叠
  // 牛顿 ↔ 康熙帝 (1654~1722) [contemporary]：重叠 68 年，但跨文化无直接关联；可加 contemporary
  // 不同文明
  // 古腾堡 (1400~1468) ↔ 马丁·路德 (1483~1546) [contemporary]：无重叠，已删
  // 古腾堡 ↔ 哥伦布 (1451~1506) [contemporary]：重叠 17 年，跨文化但同代 — 加
  { from: '古腾堡', to: '哥伦布', type: 'contemporary' },
  { from: '哥伦布', to: '古腾堡', type: 'contemporary' },
  // 古腾堡 ↔ 达·芬奇 (1452~1519) [contemporary]：重叠 16 年，文艺复兴同期
  { from: '古腾堡', to: '达·芬奇', type: 'contemporary' },
  { from: '达·芬奇', to: '古腾堡', type: 'contemporary' },
  // 马丁·路德 ↔ 哥伦布 (1451~1506) [contemporary]：路德 1483 生，无重叠（路德 1483 vs 哥伦布 1506 死，重叠 23 年）
  { from: '马丁·路德', to: '哥伦布', type: 'contemporary' },
  { from: '哥伦布', to: '马丁·路德', type: 'contemporary' },
  // 马丁·路德 ↔ 达·芬奇 (1452~1519) [contemporary]：重叠 37 年
  { from: '马丁·路德', to: '达·芬奇', type: 'contemporary' },
  { from: '达·芬奇', to: '马丁·路德', type: 'contemporary' },
  // 马丁·路德 ↔ 麦哲伦 (1480~1521) [contemporary]：重叠 41 年
  { from: '马丁·路德', to: '麦哲伦', type: 'contemporary' },
  { from: '麦哲伦', to: '马丁·路德', type: 'contemporary' },
  // 莎士比亚 (1564~1616) ↔ 麦哲伦 — 无重叠
  // 莎士比亚 ↔ 米开朗基罗 (1475~1564) — 无重叠（米开朗基罗 1564 死时莎士比亚 0 岁）
  // 莎士比亚 ↔ 马丁·路德 — 无重叠
  // 梵高 (1853~1890) ↔ 林肯 (1809~1865) — 无重叠
  // 梵高 ↔ 爱因斯坦 (1879~1955) [contemporary]：重叠 11 年，跨领域
  { from: '梵高', to: '爱因斯坦', type: 'contemporary' },
  { from: '爱因斯坦', to: '梵高', type: 'contemporary' },
  // 爱因斯坦 ↔ 维多利亚女王 — 维多利亚 1901 死，爱因斯坦 1879 生，重叠 22 年；跨领域
  { from: '爱因斯坦', to: '维多利亚女王', type: 'contemporary' },
  { from: '维多利亚女王', to: '爱因斯坦', type: 'contemporary' },
];

let added = 0, skipped = 0, dup = 0;
for (const add of additions) {
  const p = byName[add.from];
  const other = byName[add.to];
  if (!p) { console.log(`  ! not found: ${add.from}`); skipped++; continue; }
  if (!other) { console.log(`  ! not found target: ${add.to}`); skipped++; continue; }
  if (!p.relatedFigureIds) p.relatedFigureIds = [];
  // 时间一致性检查
  const o = overlap(p, other);
  const timeStrictTypes = ['contemporary', 'rival', 'family'];
  if (timeStrictTypes.includes(add.type) && o < 5) {
    console.log(`  - skip time: ${add.from} → ${add.to} [${add.type}] 重叠仅 ${o} 年`);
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

// 同步事实值
for (const p of data) {
  const f = p.facts?.find(x => x.label === '主要关系');
  if (!f) continue;
  const n = (p.relatedFigureIds || []).length;
  f.value = `${n} 位关联人物`;
}

fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');