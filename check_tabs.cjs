const fs = require('fs');
const lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

const tabs = [
  { name: 'callcenter', start: 9342, end: 9345 },
  { name: 'users', start: 9346, end: 9702 },
  { name: 'support', start: 9703, end: 9818 },
  { name: 'social', start: 9819, end: 10165 },
  { name: 'audit', start: 10166, end: 10216 },
  { name: 'maintenance', start: 10217, end: 10495 }
];

tabs.forEach(tab => {
  const content = lines.slice(tab.start - 1, tab.end).join('\n');
  let parens = 0;
  let inString = false;
  let stringChar = '';
  let inComment = false;

  for (let i = 0; i < content.length; i++) {
    const c = content[i];
    const next = content[i+1];
    const prev = content[i-1];

    if (inComment === 'line') {
      if (c === '\n') inComment = false;
      continue;
    }
    if (inComment === 'block') {
      if (c === '*' && next === '/') {
        inComment = false;
        i++;
      }
      continue;
    }
    if (!inString && c === '/' && next === '/') {
      inComment = 'line';
      i++;
      continue;
    }
    if (!inString && c === '/' && next === '*') {
      inComment = 'block';
      i++;
      continue;
    }

    if (inString) {
      if (c === stringChar && prev !== '\\') inString = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      inString = true;
      stringChar = c;
      continue;
    }

    if (c === '(') parens++;
    if (c === ')') parens--;
  }
  console.log(`Tab: ${tab.name} (${tab.start}-${tab.end}) -> Parens balance: ${parens}`);
});
