const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');

// We want to extract tags from the entire string
// Let's replace the regex lines with whitespace to preserve character indices/offsets
const cleanCode = code.replace(/[\s\S]*?(\r?\n)/g, (line, nl, offset) => {
  // Translate offset to line number
  const lineNum = code.substring(0, offset).split('\n').length;
  if (lineNum >= 7040 && lineNum <= 7080) {
    return ' '.repeat(line.length); // replace with spaces
  }
  return line;
});

// A robust regex for multi-line tags
// Matches: </TagName> or <TagName ... /> or <TagName ... >
const tagRegex = /<\/([a-zA-Z0-9\.:-]+)>|<([a-zA-Z0-9\.:-]+)(?:\s+[\s\S]*?)?(\/)?>/g;

const stack = [];
let match;

// We will map character index to line number for accurate tracking
const lineOffsets = [];
let offset = 0;
code.split('\n').forEach((line, idx) => {
  lineOffsets.push({ start: offset, end: offset + line.length + 1, lineNum: idx + 1 });
  offset += line.length + 1;
});

function getLineNum(index) {
  const found = lineOffsets.find(lo => index >= lo.start && index < lo.end);
  return found ? found.lineNum : 1;
}

while ((match = tagRegex.exec(cleanCode)) !== null) {
  const [full, closeName, openName, selfClose] = match;
  const index = match.index;
  const lineNum = getLineNum(index);

  if (lineNum < 5791 || lineNum > 10525) continue;

  const isIcon = openName && /^[A-Z]/.test(openName) && !['AnimatePresence', 'motion.div', 'CyberStarsBackground', 'FloatingWorldCupButton', 'FloatingCallCenter', 'CallCenterAdminPanel'].includes(openName);

  if (closeName) {
    // Look for matching opening tag
    let found = false;
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].name === closeName) {
        stack.splice(i, 1);
        found = true;
        break;
      }
    }
    if (!found) {
      console.log(`Unmatched closing tag: </${closeName}> on line ${lineNum}`);
    }
  } else if (openName && !selfClose && !isIcon) {
    stack.push({ name: openName, line: lineNum });
  }

  if (lineNum === 6631 || lineNum === 9178 || lineNum === 10504) {
    console.log(`Milestone line ${lineNum}: stack length is ${stack.length}`);
  }
}

console.log("Remaining unclosed tags:");
stack.forEach(t => {
  console.log(`  <${t.name}> opened on line ${t.line}`);
});
