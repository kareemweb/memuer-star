const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');

const lines = code.split('\n');
const startLine = 5790;
const endLine = lines.length;

const stack = [];
let i = 0;
let inString = false;
let stringChar = '';
let inComment = false; // 'line' or 'block'

// Reconstruct subset but keep track of original lines
const charMeta = [];
for (let lineNum = startLine; lineNum <= endLine; lineNum++) {
  if (lineNum >= 7040 && lineNum <= 7080) {
    continue; // Skip regex lines
  }
  const lineText = lines[lineNum - 1];
  for (let col = 1; col <= lineText.length; col++) {
    charMeta.push({ char: lineText[col - 1], line: lineNum, col });
  }
  charMeta.push({ char: '\n', line: lineNum, col: lineText.length + 1 });
}

while (i < charMeta.length) {
  const item = charMeta[i];
  const char = item.char;
  const nextItem = charMeta[i+1];
  const next = nextItem ? nextItem.char : '';
  const prevItem = charMeta[i-1];
  const prev = prevItem ? prevItem.char : '';

  // Comment Handling
  if (inComment === 'line') {
    if (char === '\n') {
      inComment = false;
    }
    i++;
    continue;
  }
  if (inComment === 'block') {
    if (char === '*' && next === '/') {
      inComment = false;
      i += 2;
    } else {
      i++;
    }
    continue;
  }

  // Detect comments starting
  if (!inString && char === '/' && next === '/') {
    inComment = 'line';
    i += 2;
    continue;
  }
  if (!inString && char === '/' && next === '*') {
    inComment = 'block';
    i += 2;
    continue;
  }

  // String Handling
  if (inString) {
    if (char === stringChar && prev !== '\\') {
      inString = false;
    }
    i++;
    continue;
  }
  if (char === '"' || char === "'" || char === '`') {
    inString = true;
    stringChar = char;
    i++;
    continue;
  }

  // JSX comment starts { /* and ends */ }
  // To handle JSX comments properly, when we see { and next is /* we can skip the braces completely!
  if (char === '{' && next === '/' && charMeta[i+2] && charMeta[i+2].char === '*') {
    // Find the end of this JSX comment: */ }
    let foundEnd = false;
    let j = i + 3;
    while (j < charMeta.length - 2) {
      if (charMeta[j].char === '*' && charMeta[j+1].char === '/' && charMeta[j+2].char === '}') {
        i = j + 3;
        foundEnd = true;
        break;
      }
      j++;
    }
    if (foundEnd) {
      continue;
    }
  }

  // Braces / Parens / Brackets
  if (char === '(' || char === '{' || char === '[') {
    stack.push({ char, line: item.line, col: item.col });
  } else if (char === ')' || char === '}' || char === ']') {
    const last = stack[stack.length - 1];
    if (!last) {
      // console.log(`Unmatched closing ${char} at line ${item.line}, col ${item.col}`);
      i++;
      continue;
    }
    if (
      (char === ')' && last.char === '(') ||
      (char === '}' && last.char === '{') ||
      (char === ']' && last.char === '[')
    ) {
      stack.pop();
    } else {
      // console.log(`Mismatch: found ${char} at line ${item.line}, col ${item.col} but expected matching for ${last.char} from line ${last.line}, col ${last.col}`);
      stack.pop();
    }
  }

  i++;
}

console.log("Parsing finished. Remaining stack length:", stack.length);
if (stack.length > 0) {
  console.log("Unclosed brackets in return statement (robust parse):");
  stack.forEach(item => {
    console.log(`  ${item.char} opened at line ${item.line}, col ${item.col}`);
  });
}
