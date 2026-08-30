const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');

const lines = code.split('\n');

const startLine = 1;
const endLine = lines.length;

const stack = [];
let inString = false;
let stringChar = '';
let inComment = false; // 'line' or 'block'

for (let r = startLine; r <= endLine; r++) {
  // Skip regex lines
  if (r >= 7040 && r <= 7080) {
    continue;
  }

  const line = lines[r - 1];
  for (let c = 0; c < line.length; c++) {
    const char = line[c];
    const next = line[c+1];
    const prev = line[c-1];

    if (inComment === 'line') {
      continue;
    }
    if (inComment === 'block') {
      if (char === '*' && next === '/') {
        inComment = false;
        c++;
      }
      continue;
    }

    if (!inString && char === '/' && next === '/') {
      inComment = 'line';
      c++;
      continue;
    }
    if (!inString && char === '/' && next === '*') {
      inComment = 'block';
      c++;
      continue;
    }

    if (inString) {
      if (char === stringChar && prev !== '\\') {
        inString = false;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      inString = true;
      stringChar = char;
      continue;
    }

    // JSX comments like { /* ... */ }
    if (char === '{' && next === '/' && line[c+2] === '*') {
      // Find matching */ }
      let foundEnd = false;
      let j = c + 3;
      while (j < line.length - 2) {
        if (line[j] === '*' && line[j+1] === '/' && line[j+2] === '}') {
          c = j + 2;
          foundEnd = true;
          break;
        }
        j++;
      }
      if (foundEnd) continue;
    }

    if (char === '(' || char === '{' || char === '[') {
      stack.push({ char, line: r, col: c + 1 });
    } else if (char === ')' || char === '}' || char === ']') {
      const last = stack[stack.length - 1];
      if (!last) continue;
      if (
        (char === ')' && last.char === '(') ||
        (char === '}' && last.char === '{') ||
        (char === ']' && last.char === '[')
      ) {
        stack.pop();
      } else {
        console.log(`Mismatch: found ${char} at line ${r}, col ${c + 1} but expected matching for ${last.char} from line ${last.line}, col ${last.col}`);
        stack.pop();
      }
    }
  }

  if (inComment === 'line') {
    inComment = false;
  }
}

console.log("Remaining Stack:");
stack.forEach(s => {
  console.log(`  ${s.char} opened at line ${s.line}, col ${s.col}`);
});
