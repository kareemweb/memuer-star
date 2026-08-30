const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');

const stack = [];
let inString = false;
let stringChar = '';
let inComment = false;
let inRegex = false;

for (let i = 0; i < code.length; i++) {
  const char = code[i];
  const next = code[i+1];
  const prev = code[i-1];

  // Handle single line comments
  if (inComment === 'line') {
    if (char === '\n') inComment = false;
    continue;
  }

  // Handle multi-line comments
  if (inComment === 'block') {
    if (char === '*' && next === '/') {
      inComment = false;
      i++;
    }
    continue;
  }

  // Handle comments starting
  if (!inString && char === '/' && next === '/') {
    inComment = 'line';
    i++;
    continue;
  }
  if (!inString && char === '/' && next === '*') {
    inComment = 'block';
    i++;
    continue;
  }

  // Handle strings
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

  // Braces / Parens / Brackets
  if (char === '(' || char === '{' || char === '[') {
    stack.push({ char, index: i, line: code.slice(0, i).split('\n').length });
  } else if (char === ')' || char === '}' || char === ']') {
    const last = stack[stack.length - 1];
    if (!last) {
      console.log(`Unmatched closing ${char} at index ${i}, line ${code.slice(0, i).split('\n').length}`);
      continue;
    }
    if (
      (char === ')' && last.char === '(') ||
      (char === '}' && last.char === '{') ||
      (char === ']' && last.char === '[')
    ) {
      stack.pop();
    } else {
      console.log(`Mismatch: found ${char} at line ${code.slice(0, i).split('\n').length} but last open was ${last.char} at line ${last.line}`);
      // pop to keep going
      stack.pop();
    }
  }
}

console.log("Parsing finished. Stack length:", stack.length);
if (stack.length > 0) {
  console.log("Unclosed items (last 10):", stack.slice(-10));
}
