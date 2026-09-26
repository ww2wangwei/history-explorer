// scripts/fix-people-eraids.mjs — Fix obviously wrong 所属朝代/eraIds assignments
import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/people.json', 'utf8'));

// Definite fixes (verified against descriptions):
const fixes = {
  '拿破仑':         ['france'],                                   // was italy-rome-republic — WRONG, was French
  '古腾堡':         ['holy-roman'],                               // was prussia — WRONG, Prussia didn't exist yet (1701+); Gutenberg was in Mainz (Holy Roman Empire)
  '释迦牟尼':       [],                                            // was spring-autumn — WRONG, Buddha was Indian; no India era exists, so remove
};

let fixed = 0;
for (const p of data) {
  for (const [name, newEids] of Object.entries(fixes)) {
    if (p.name.includes(name)) {
      const old = JSON.stringify(p.eraIds);
      p.eraIds = newEids;
      console.log(`  ${p.name}: ${old} → ${JSON.stringify(newEids)}`);
      fixed++;
    }
  }
}

console.log(`Fixed: ${fixed}`);
fs.writeFileSync('src/data/people.json.tmp', JSON.stringify(data, null, 2));
fs.renameSync('src/data/people.json.tmp', 'src/data/people.json');