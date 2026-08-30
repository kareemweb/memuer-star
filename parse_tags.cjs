const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');

// A very basic JSX parser/tokenizer to track element matching
let i = 0;
const stack = [];
const lines = code.split('\n');

function getLineAndCol(index) {
  let line = 1;
  let col = 1;
  for (let p = 0; p < index; p++) {
    if (code[p] === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
  }
  return { line, col };
}

// We only care about matching JSX tags like <div>, </div>, <motion.div>, </motion.div>, etc.
// But we must ignore self-closing tags like <img />, <input />, <button /> if self-closing, etc.
// And we must ignore strings, comments, and curly brace JS expressions to avoid confusion.

let inComment = false;
let inString = false;
let stringChar = '';

while (i < code.length) {
  const char = code[i];
  const next = code[i+1];
  const prev = code[i-1];

  // Handle comments
  if (inComment === 'line') {
    if (char === '\n') inComment = false;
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

  // Handle strings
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

  // Handle JSX tags
  if (char === '<') {
    // Check if it is a comment, or generic, or comparison
    if (next === '!' || next === '/' || /[a-zA-Z_]/.test(next)) {
      // It is likely a tag start
      let endTag = code.indexOf('>', i);
      if (endTag === -1) {
        i++;
        continue;
      }
      const tagContent = code.slice(i, endTag + 1).trim();
      
      // If it is a comment
      if (tagContent.startsWith('<!--')) {
        i = endTag + 1;
        continue;
      }

      const isClosing = tagContent.startsWith('</');
      const isSelfClosing = tagContent.endsWith('/>');

      if (!isSelfClosing) {
        // Extract tag name
        let tagName = '';
        if (isClosing) {
          tagName = tagContent.slice(2, -1).trim().split(/\s+/)[0];
        } else {
          tagName = tagContent.slice(1, -1).trim().split(/\s+/)[0];
        }

        // Clean tag name if it ends with > or has spaces
        tagName = tagName.replace('>', '');

        // We only care about standard and motion tags like div, motion.div, form, main, section, etc.
        // We will push/pop them
        if (tagName && !['br', 'hr', 'img', 'input', 'link', 'meta'].includes(tagName.toLowerCase())) {
          const loc = getLineAndCol(i);
          if (isClosing) {
            const last = stack.pop();
            if (!last) {
              console.log(`Unmatched closing tag </${tagName}> at line ${loc.line}, col ${loc.col}`);
            } else if (last.name !== tagName) {
              console.log(`Mismatch: found </${tagName}> at line ${loc.line}, col ${loc.col} but expected </${last.name}> (opened at line ${last.line}, col ${last.col})`);
              // Put it back to keep stack reasonable
              stack.push(last);
            }
          } else {
            stack.push({ name: tagName, line: loc.line, col: loc.col });
          }
        }
      }
      i = endTag + 1;
      continue;
    }
  }

  i++;
}

console.log("Tag parsing finished. Stack length:", stack.length);
if (stack.length > 0) {
  console.log("Unclosed tags:", stack.slice(-15));
}
