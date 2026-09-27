// scripts/restore-relations.mjs — Restore lost core relations and add core ruler-subject / ruler-ruler relations
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byName = Object.fromEntries(data.map(p => [p.name, p]));

function overlap(a, b) {
  const [a0, a1] = [a.birthYear ?? 0, a.deathYear ?? (a.birthYear ?? 0) + 60];
  const [b0, b1] = [b.birthYear ?? 0, b.deathYear ?? (b.birthYear ?? 0) + 60];
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

// 核心关系：君臣、师承、同代、家族、政治对手、传承（直接联系）
const additions = [
  // ===== 古希腊哲学 =====
  { from: '苏格拉底', to: '柏拉图', type: 'mentor' },    // 柏拉图是苏格拉底学生
  { from: '苏格拉底', to: '亚里士多德', type: 'successor' }, // 亚里士多德承苏格拉底传统
  { from: '柏拉图', to: '苏格拉底', type: 'mentor' },     // 已有
  { from: '柏拉图', to: '亚里士多德', type: 'mentor' },   // 已有
  { from: '亚里士多德', to: '柏拉图', type: 'mentor' },   // 已有
  { from: '亚里士多德', to: '苏格拉底', type: 'successor' }, // 师承柏拉图学园
  { from: '亚里士多德', to: '亚历山大大帝', type: 'mentor' }, // 已有
  { from: '亚历山大大帝', to: '亚里士多德', type: 'mentor' }, // 已有

  // ===== 罗马 =====
  { from: '尤利乌斯·凯撒', to: '屋大维（奥古斯都）', type: 'successor' }, // 屋大维是凯撒继承人
  { from: '屋大维（奥古斯都）', to: '尤利乌斯·凯撒', type: 'mentor' }, // 屋大维为凯撒养子
  { from: '马可·奥勒留', to: '屋大维（奥古斯都）', type: 'successor' }, // 罗马帝国传承
  { from: '君士坦丁大帝', to: '屋大维（奥古斯都）', type: 'successor' }, // 罗马帝国传承
  { from: '屋大维（奥古斯都）', to: '耶稣', type: 'contemporary' }, // 同期

  // ===== 春秋战国 =====
  { from: '孔子', to: '老子', type: 'contemporary' }, // 已有
  { from: '孔子', to: '孟子', type: 'successor' },    // 已有
  { from: '孔子', to: '孙子', type: 'contemporary' }, // 已有
  { from: '老子', to: '孔子', type: 'contemporary' }, // 已有
  { from: '老子', to: '庄子', type: 'successor' },    // 道家传承
  { from: '庄子', to: '老子', type: 'mentor' },       // 已有
  { from: '庄子', to: '孟子', type: 'contemporary' }, // 已有
  { from: '孟子', to: '孔子', type: 'mentor' },       // 已有
  { from: '孟子', to: '庄子', type: 'contemporary' }, // 已有
  { from: '孟子', to: '商鞅', type: 'rival' },        // 孟子 vs 商鞅：儒家 vs 法家
  { from: '商鞅', to: '庄子', type: 'contemporary' }, // 已有
  { from: '屈原', to: '庄子', type: 'contemporary' }, // 已有

  // ===== 西汉 =====
  { from: '汉武帝', to: '司马迁', type: 'subject' },  // 已有
  { from: '司马迁', to: '汉武帝', type: 'subject' },  // 已有

  // ===== 东汉 =====
  { from: '张衡', to: '蔡伦', type: 'contemporary' }, // 已有

  // ===== 唐 =====
  { from: '唐太宗', to: '魏徵', type: 'subject' },    // 已有
  { from: '魏徵', to: '唐太宗', type: 'subject' },    // 魏徵侍唐太宗
  { from: '唐太宗', to: '武则天', type: 'family' },   // 已有
  { from: '武则天', to: '唐太宗', type: 'family' },   // 已有
  { from: '武则天', to: '魏徵', type: 'contemporary' }, // 已有
  { from: '李白', to: '杜甫', type: 'contemporary' }, // 已有
  { from: '李白', to: '王维', type: 'contemporary' }, // 已有
  { from: '杜甫', to: '李白', type: 'contemporary' }, // 已有
  { from: '杜甫', to: '王维', type: 'contemporary' }, // 已有
  { from: '王维', to: '李白', type: 'contemporary' }, // 已有
  { from: '王维', to: '杜甫', type: 'contemporary' }, // 已有

  // ===== 北宋 =====
  { from: '司马光', to: '欧阳修', type: 'contemporary' }, // 已有
  { from: '司马光', to: '苏颂', type: 'contemporary' },   // 已有
  { from: '司马光', to: '沈括', type: 'contemporary' },   // 已有
  { from: '欧阳修', to: '司马光', type: 'contemporary' }, // 已有
  { from: '欧阳修', to: '苏颂', type: 'contemporary' },   // 已有
  { from: '欧阳修', to: '包拯', type: 'contemporary' },   // 已有
  { from: '苏颂', to: '欧阳修', type: 'contemporary' },   // 已有
  { from: '苏颂', to: '司马光', type: 'contemporary' },   // 已有
  { from: '苏颂', to: '沈括', type: 'contemporary' },     // 已有
  { from: '苏颂', to: '宋徽宗', type: 'subject' },        // 已有
  { from: '沈括', to: '欧阳修', type: 'contemporary' },   // 已有
  { from: '沈括', to: '苏颂', type: 'contemporary' },     // 已有
  { from: '沈括', to: '司马光', type: 'contemporary' },   // 已有
  { from: '沈括', to: '包拯', type: 'contemporary' },     // 已有
  { from: '沈括', to: '宋徽宗', type: 'subject' },        // 已有
  { from: '包拯', to: '欧阳修', type: 'contemporary' },   // 已有
  { from: '包拯', to: '沈括', type: 'contemporary' },     // 已有
  { from: '宋徽宗', to: '苏颂', type: 'subject' },        // 已有
  { from: '宋徽宗', to: '沈括', type: 'subject' },        // 已有

  // ===== 南宋 =====
  { from: '朱熹', to: '陆游', type: 'contemporary' },    // 已有
  { from: '朱熹', to: '岳飞', type: 'contemporary' },    // 已有
  { from: '陆游', to: '朱熹', type: 'contemporary' },    // 已有
  { from: '陆游', to: '岳飞', type: 'contemporary' },    // 已有
  { from: '岳飞', to: '陆游', type: 'contemporary' },    // 已有

  // ===== 明 =====
  { from: '明成祖', to: '郑和', type: 'subject' },       // 已有
  { from: '郑和', to: '明成祖', type: 'subject' },       // 已有
  { from: '郑成功', to: '康熙帝', type: 'rival' },       // 已有
  { from: '康熙帝', to: '郑成功', type: 'rival' },       // 已有

  // ===== 文艺复兴 =====
  { from: '哥伦布', to: '麦哲伦', type: 'contemporary' }, // 已有
  { from: '麦哲伦', to: '哥伦布', type: 'contemporary' }, // 已有
  { from: '哥伦布', to: '达·芬奇', type: 'contemporary' }, // 已有
  { from: '哥伦布', to: '古腾堡', type: 'contemporary' }, // 已有
  { from: '麦哲伦', to: '达·芬奇', type: 'contemporary' }, // 已有
  { from: '达·芬奇', to: '哥伦布', type: 'contemporary' }, // 已有
  { from: '达·芬奇', to: '麦哲伦', type: 'contemporary' }, // 已有
  { from: '达·芬奇', to: '米开朗基罗', type: 'rival' },   // 已有
  { from: '达·芬奇', to: '古腾堡', type: 'contemporary' }, // 已有
  { from: '达·芬奇', to: '马丁·路德', type: 'contemporary' }, // 已有
  { from: '米开朗基罗', to: '达·芬奇', type: 'rival' },  // 已有
  { from: '古腾堡', to: '哥伦布', type: 'contemporary' }, // 已有
  { from: '古腾堡', to: '达·芬奇', type: 'contemporary' }, // 已有
  { from: '马丁·路德', to: '古腾堡', type: 'contemporary' }, // 已有
  { from: '马丁·路德', to: '哥伦布', type: 'contemporary' }, // 已有
  { from: '马丁·路德', to: '达·芬奇', type: 'contemporary' }, // 已有
  { from: '马丁·路德', to: '麦哲伦', type: 'contemporary' }, // 已有

  // ===== 启蒙 / 现代 =====
  { from: '拿破仑', to: '乔治·华盛顿', type: 'rival' }, // 跨大西洋同期
  { from: '拿破仑', to: '林肯', type: 'rival' },        // 跨大西洋同期
  { from: '乔治·华盛顿', to: '林肯', type: 'successor' }, // 已有
  { from: '乔治·华盛顿', to: '拿破仑', type: 'rival' }, // 已有
  { from: '乔治·华盛顿', to: '牛顿', type: 'successor' }, // 美国启蒙传统承牛顿
  { from: '林肯', to: '乔治·华盛顿', type: 'mentor' },   // 已有
  { from: '林肯', to: '拿破仑', type: 'rival' },        // 已有
  { from: '牛顿', to: '康熙帝', type: 'contemporary' },  // 已有
  { from: '牛顿', to: '爱因斯坦', type: 'successor' },   // 已有
  { from: '爱因斯坦', to: '牛顿', type: 'mentor' },      // 已有
  { from: '爱因斯坦', to: '梵高', type: 'contemporary' }, // 已有
  { from: '爱因斯坦', to: '维多利亚女王', type: 'contemporary' }, // 已有
  { from: '维多利亚女王', to: '爱因斯坦', type: 'contemporary' }, // 已有
  { from: '梵高', to: '爱因斯坦', type: 'contemporary' }, // 已有

  // ===== 三国 =====
  { from: '曹操', to: '诸葛亮', type: 'rival' },        // 已有
  { from: '诸葛亮', to: '曹操', type: 'rival' },        // 已有

  // ===== 跨文明 =====
  { from: '释迦牟尼', to: '孔子', type: 'contemporary' }, // 已有

  // ===== 阿拉伯 =====
  { from: '萨拉丁', to: '成吉思汗', type: 'contemporary' }, // 已有
  { from: '成吉思汗', to: '萨拉丁', type: 'contemporary' }, // 已有

  // ===== 晚唐 =====
  { from: '白居易', to: '李白', type: 'successor' },    // 已有
  { from: '白居易', to: '杜甫', type: 'successor' },    // 已有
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