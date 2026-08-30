const fs = require('fs');

const refLines = fs.readFileSync('github_code/src/App.tsx', 'binary').split('\n').slice(6109, 6140);
const curLines = fs.readFileSync('src/App.tsx', 'binary').split('\n').slice(10494, 10525);

console.log("Reference (github_code)                 | Current (src/App.tsx)");
console.log("----------------------------------------+----------------------------------------");
const max = Math.max(refLines.length, curLines.length);
for (let i = 0; i < max; i++) {
  const ref = refLines[i] !== undefined ? `${i + 6110}: ${refLines[i]}` : '';
  const cur = curLines[i] !== undefined ? `${i + 10495}: ${curLines[i]}` : '';
  
  console.log(ref.padEnd(40) + ' | ' + cur);
}
