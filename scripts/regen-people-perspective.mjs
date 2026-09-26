// scripts/regen-people-perspective.mjs — Rewrite 学习视角 sections in people.json
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));

function factValue(f) {
  if (typeof f === 'string') return f;
  if (f && typeof f === 'object') {
    if (f.value) return f.value.replace(/\*\*/g, '');
    if (f.label) return f.label;
  }
  return '';
}

let fixed = 0;
for (const p of data) {
  (p.sections || []).forEach((s, i) => {
    const body = s.body || s.text || '';
    if (!body.includes('研究') || !body.includes('应关注')) return;

    const desc = p.description || '';
    const facts = (p.facts || []).map(factValue).filter(f => f && f.length > 2 && !['姓名', '身份', '生卒年', '人物分类', '所属朝代/文明', '主要关系'].includes(f));
    const name = p.name;

    // Extract content from description, ensuring each fragment ends with 。
    const rawSentences = desc.split(/(?<=[。！？])/);
    const sentences = rawSentences
      .map(s => s.trim())
      .filter(s => s.length > 5)
      .map(s => s.endsWith('。') || s.endsWith('！') || s.endsWith('？') ? s : s + '。');

    // Build 4 dimensions
    // 1) 历史背景 — first sentence(s) describing origin/era
    let background = sentences[0] || `${name}所处的历史时代是理解其行为逻辑的前提。`;
    // 2) 主要成就 — sentence containing achievement verbs
    let achievement = '';
    for (const s of sentences.slice(1)) {
      if (s.includes('统一') || s.includes('创') || s.includes('建') || s.includes('平') || s.includes('修') || s.includes('奠') || s.includes('开')) {
        achievement = s;
        break;
      }
    }
    if (!achievement) achievement = sentences[1] || sentences[0] || `${name}在历史上作出了重要贡献。`;
    // 3) 后世影响 — sentence mentioning lasting impact
    let impact = sentences.find(s => s.includes('奠') || s.includes('深远') || s.includes('影响') || s.includes('开') || s.includes('创')) || sentences[sentences.length - 1] || `${name}对后世产生深远影响。`;
    // 4) 评价变迁 — fixed template (this dimension is inherently comparative, not factual)
    let evalChange = `${name}在不同时期的评价呈现**变化**：早期因**当代政治需要**而被**推崇或批判**，后世**史家**根据**时代精神**与**价值观**变化，重新评估其**历史地位**——这种**评价变迁**本身即为**史学史**的**重要案例**。`;

    s.body = `研究 **${name}** 应关注：\n\n①**其历史背景（时代特征）** —— ${background}这是理解 **${name}** 的**时代坐标**，脱离此背景将无法理解其**行为逻辑**。\n\n②**主要成就（制度/思想/作品）** —— ${achievement}这些**成就**奠定了 **${name}** 的**历史地位**，是评价其**功过**的**核心依据**。\n\n③**对后世的影响（思想流变、文化符号）** —— ${impact}后世**思想家**、**政治家**、**文化创造者**不断**援引**或**批评** **${name}**，形成**持续的文化回响**。\n\n④**不同历史时期的评价变迁** —— ${evalChange}`;

    fixed++;
  });
}

console.log(`Fixed: ${fixed}`);
fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');