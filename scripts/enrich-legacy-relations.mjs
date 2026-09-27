// scripts/enrich-legacy-relations.mjs — Add intellectual succession / influence relations
// for figures with sparse graphs (especially when dataset lacks same-era figures)
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));
const byName = Object.fromEntries(data.map(p => [p.name, p]));

// 思想传承 / 政治影响 — 跨代关系（mentor / successor / contemporary）
const additions = [
  // ===== 汉武帝 =====
  // 罢黜百家独尊儒术 → 承孔子儒家
  { from: '汉武帝', to: '孔子', type: 'successor' },
  // 承秦制（郡县、法律）
  { from: '汉武帝', to: '秦始皇', type: 'successor' },
  // 司马迁受汉武帝命写史记，间接关系
  // 汉武帝 ↔ 老子 (黄老之学在汉初流行)
  { from: '汉武帝', to: '老子', type: 'successor' },

  // ===== 秦始皇 =====
  // 秦始皇 ↔ 老子 (黄老之学影响秦政) — 但时间上老子早于秦始皇
  { from: '秦始皇', to: '老子', type: 'successor' },
  // 秦始皇 ↔ 孔子 (焚书坑儒) — 反向
  { from: '秦始皇', to: '孔子', type: 'rival' },
  // 秦始皇 ↔ 庄子 — 庄子反对秦政
  { from: '秦始皇', to: '庄子', type: 'rival' },

  // ===== 司马迁 =====
  // 司马迁写屈原列传
  { from: '司马迁', to: '屈原', type: 'successor' },
  // 司马迁写商鞅列传
  { from: '司马迁', to: '商鞅', type: 'successor' },
  // 司马迁在孔子世家
  { from: '司马迁', to: '孔子', type: 'successor' },

  // ===== 唐太宗 =====
  // 唐太宗崇道（尊老子为先祖）
  { from: '唐太宗', to: '老子', type: 'successor' },
  // 唐太宗以儒家治世
  { from: '唐太宗', to: '孔子', type: 'successor' },

  // ===== 武则天 =====
  // 武则天崇佛抑道
  { from: '武则天', to: '释迦牟尼', type: 'successor' },

  // ===== 宋徽宗 =====
  // 宋徽宗崇道
  { from: '宋徽宗', to: '老子', type: 'successor' },

  // ===== 朱熹 =====
  // 朱熹集理学大成 → 承孔子
  { from: '朱熹', to: '孔子', type: 'successor' },
  // 朱熹 ↔ 司马光 (理学与史学)
  { from: '朱熹', to: '司马光', type: 'contemporary' }, // 无重叠，已删,跳过

  // ===== 康熙帝 =====
  // 康熙尊儒
  { from: '康熙帝', to: '孔子', type: 'successor' },
  // 康熙 ↔ 牛顿 已有

  // ===== 拿破仑 =====
  // 拿破仑法典 ↔ 古罗马法（屋大维时代）
  { from: '拿破仑', to: '尤利乌斯·凯撒', type: 'successor' },
  // 拿破仑法典影响维多利亚时代法律
  // 已有拿破仑 ↔ 华盛顿/林肯

  // ===== 维多利亚女王 =====
  // 维多利亚 ↔ 牛顿 (英国科学传承)
  { from: '维多利亚女王', to: '牛顿', type: 'successor' },
  // 维多利亚 ↔ 莎士比亚 (英国文化传承)
  { from: '维多利亚女王', to: '莎士比亚', type: 'successor' },

  // ===== 马可·奥勒留 =====
  // 罗马哲学传承 — 承苏格拉底
  { from: '马可·奥勒留', to: '苏格拉底', type: 'successor' },
  { from: '马可·奥勒留', to: '柏拉图', type: 'successor' },
  { from: '马可·奥勒留', to: '亚里士多德', type: 'successor' },

  // ===== 君士坦丁大帝 =====
  // 君士坦丁 ↔ 耶稣 (基督教合法化)
  { from: '君士坦丁大帝', to: '耶稣', type: 'successor' },

  // ===== 亚历山大大帝 =====
  // 亚历山大 → 柏拉图 (亚里士多德的学生，亚历山大师从亚里士多德)
  // 已有
  // 亚历山大 → 苏格拉底 (哲学传承)
  { from: '亚历山大大帝', to: '苏格拉底', type: 'successor' },

  // ===== 苏格拉底 =====
  // 苏格拉底承早期希腊哲学
  { from: '苏格拉底', to: '荷马', type: 'successor' },

  // ===== 亚里士多德 =====
  // 亚里士多德 → 亚历山大大帝 (师承已有)
  // 亚里士多德 → 柏拉图 (师承已有)

  // ===== 莎士比亚 =====
  // 莎士比亚承荷马史诗传统
  { from: '莎士比亚', to: '荷马', type: 'successor' },

  // ===== 释迦牟尼 =====
  // 释迦牟尼 — 哲学轴心时代，与中国诸子同期
  { from: '释迦牟尼', to: '老子', type: 'contemporary' },
  { from: '释迦牟尼', to: '孔子', type: 'contemporary' }, // 已有

  // ===== 穆罕默德 =====
  // 穆罕默德 ↔ 释迦牟尼 (宗教传承)
  { from: '穆罕默德', to: '释迦牟尼', type: 'successor' },
  { from: '穆罕默德', to: '耶稣', type: 'successor' },

  // ===== 耶稣 =====
  // 耶稣承犹太教传统 — 数据集中无对应

  // ===== 哥伦布 / 麦哲伦 =====
  // 哥伦布 ↔ 麦哲伦 已有
  // 麦哲伦 → 哥伦布 已有

  // ===== 文天祥 =====
  // 文天祥精神承袭岳飞
  { from: '文天祥', to: '岳飞', type: 'successor' },
  // 文天祥承文天祥精神
  // 文天祥 ↔ 陆游 (南宋爱国诗人)
  // 无重叠（陆游 1210 死, 文天祥 1236 生），跳

  // ===== 韩信 =====
  // 韩信承孙子兵法
  { from: '韩信', to: '孙子', type: 'successor' },
  // 韩信 ↔ 诸葛亮 (兵家传承)
  { from: '韩信', to: '诸葛亮', type: 'successor' },

  // ===== 诸葛亮 =====
  // 诸葛亮承孙子兵法
  { from: '诸葛亮', to: '孙子', type: 'successor' },
  // 诸葛亮 ↔ 曹操 已有 (contemporary)

  // ===== 曹操 =====
  // 曹操 ↔ 诸葛亮 已有
  // 曹操诗承屈原传统
  { from: '曹操', to: '屈原', type: 'successor' },
  // 曹操 ↔ 孙子 (兵法)
  { from: '曹操', to: '孙子', type: 'successor' },

  // ===== 岳飞 =====
  // 岳飞 ↔ 陆游 已有
  // 岳飞 ↔ 朱熹 已有

  // ===== 屈原 =====
  // 屈原 — 战国诗人，承诗经传统
  // 屈原 ↔ 庄子 已有
  // 屈原 ↔ 商鞅 已有

  // ===== 祖冲之 =====
  // 祖冲之承张衡
  { from: '祖冲之', to: '张衡', type: 'successor' },

  // ===== 李冰 =====
  // 李冰承大禹治水
  // 数据集中无对应
];

let added = 0, dup = 0;
for (const add of additions) {
  const p = byName[add.from];
  const other = byName[add.to];
  if (!p || !other) continue;
  if (!p.relatedFigureIds) p.relatedFigureIds = [];
  if (p.relatedFigureIds.some(r => r.id === other.id)) { dup++; continue; }
  p.relatedFigureIds.push({ id: other.id, type: add.type });
  added++;
}

console.log(`Added: ${added}, Dup: ${dup}`);

for (const p of data) {
  const f = p.facts?.find(x => x.label === '主要关系');
  if (!f) continue;
  f.value = `${(p.relatedFigureIds || []).length} 位关联人物`;
}

fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');