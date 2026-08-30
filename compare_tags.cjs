const fs = require('fs');

const refCode = fs.readFileSync('github_code/src/App.tsx', 'utf8').split('\n').slice(5841, 6119).join('\n');
const curCode = fs.readFileSync('src/App.tsx', 'utf8').split('\n').slice(10216, 10505).join('\n');

function extractDivTags(code) {
  const tagRegex = /<\/div>|<div(?:\s+[^>]*?)?>/g;
  const tags = [];
  let match;
  while ((match = tagRegex.exec(code)) !== null) {
    tags.push(match[0].startsWith('</') ? 'CLOSE' : 'OPEN');
  }
  return tags;
}

const refTags = extractDivTags(refCode);
const curTags = extractDivTags(curCode);

console.log("Comparative Tag Counts:");
console.log(`Reference has ${refTags.filter(t => t === 'OPEN').length} OPEN, ${refTags.filter(t => t === 'CLOSE').length} CLOSE`);
console.log(`Current has ${curTags.filter(t => t === 'OPEN').length} OPEN, ${curTags.filter(t => t === 'CLOSE').length} CLOSE`);

console.log("\nTag Trace (Ref vs Cur):");
const max = Math.max(refTags.length, curTags.length);
for (let i = 0; i < max; i++) {
  console.log(`${i}:`.padEnd(5) + (refTags[i] || '---').padEnd(15) + ' | ' + (curTags[i] || '---'));
}
