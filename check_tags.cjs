const fs = require('fs');
const lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

const startLine = 5790;
const endLine = 10522;

const tagStack = [];

for (let r = startLine; r <= endLine; r++) {
  // Skip the regex lines that confuse simple parsing
  if (r >= 7040 && r <= 7080) {
    continue;
  }

  const line = lines[r - 1];
  
  // A simple regex to find JSX opening, closing, and self-closing tags
  // Matches: <TagName or </TagName> or <TagName ... />
  // We need to be careful with comparison operators like < or > in JS expressions.
  // To avoid false matches from JS expressions, we only match word characters inside tags.
  const tagRegex = /<\/([a-zA-Z0-9\.-]+)>|<([a-zA-Z0-9\.-]+)(?:\s+[^>]*?)?(\/)?>/g;
  
  let match;
  while ((match = tagRegex.exec(line)) !== null) {
    const [full, closeName, openName, selfClose] = match;
    
    // Ignore html tags in string literals, or inside comments
    // Let's print them for manual inspection or simple tracking
    if (closeName) {
      const last = tagStack[tagStack.length - 1];
      if (last && last.name === closeName) {
        tagStack.pop();
      } else {
        console.log(`Mismatch or Extra closing tag: </${closeName}> on line ${r}`);
        if (last) {
          console.log(`  Expected matching </${last.name}> opened on line ${last.line}`);
        }
      }
    } else if (openName) {
      if (selfClose) {
        // Self-closing tag, ignore
      } else {
        // Ignore known common non-JSX symbols, or ignore lowercase standard HTML tags if they are highly nested,
        // but let's keep all of them to be robust.
        tagStack.push({ name: openName, line: r });
      }
    }
  }
}

console.log("Remaining unclosed tags:");
tagStack.forEach(t => {
  console.log(`  <${t.name}> opened on line ${t.line}`);
});
