const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');
const lines = code.split('\n');

const startLine = 5790;
const endLine = 10505;

let openDivs = 0;
let closeDivs = 0;

for (let r = startLine; r <= endLine; r++) {
  // Skip regex lines
  if (r >= 7040 && r <= 7080) {
    continue;
  }
  const line = lines[r - 1];
  
  // Find all <div (not inside comments/strings)
  // Let's do a simple count for now but print any suspicious ones
  const matchesOpen = line.match(/<div(\s|>)/g);
  if (matchesOpen) {
    openDivs += matchesOpen.length;
  }
  
  const matchesClose = line.match(/<\/div>/g);
  if (matchesClose) {
    closeDivs += matchesClose.length;
  }
}

console.log(`From line 5790 to 10505:`);
console.log(`  Open <div> tags: ${openDivs}`);
console.log(`  Close </div> tags: ${closeDivs}`);
console.log(`  Difference (open - close): ${openDivs - closeDivs}`);
