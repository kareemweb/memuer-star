const fs = require('fs');
const lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

const startLine = 9180;
const endLine = 10502;

const stack = [];

// void tags to ignore
const voidTags = ['img', 'input', 'br', 'hr', 'meta', 'link', 'textarea', 'video', 'source'];

for (let r = startLine; r <= endLine; r++) {
  const line = lines[r - 1];
  
  // Regex to find JSX tags, handling multi-line tags if we process line-by-line
  // Since we are line-by-line, let's just find tags that open and close
  const tagRegex = /<\/([a-zA-Z0-9\.-]+)>|<([a-zA-Z0-9\.-]+)(?:\s+[^>]*?)?(\/)?>/g;
  
  let match;
  while ((match = tagRegex.exec(line)) !== null) {
    const [full, closeName, openName, selfClose] = match;
    
    if (closeName) {
      if (voidTags.includes(closeName)) continue;
      
      const last = stack[stack.length - 1];
      if (last && last.name === closeName) {
        stack.pop();
      } else {
        console.log(`Mismatch/Extra closing tag inside Admin Panel: </${closeName}> on line ${r}`);
        if (last) {
          console.log(`  Expected matching </${last.name}> opened on line ${last.line}`);
        }
      }
    } else if (openName) {
      if (selfClose) continue;
      if (voidTags.includes(openName)) continue;
      
      // Ignore React icons or components that are self-closing but not marked with /
      const isIcon = /^[A-Z]/.test(openName) && !['AnimatePresence', 'motion.div', 'CyberStarsBackground', 'FloatingWorldCupButton', 'FloatingCallCenter', 'CallCenterAdminPanel'].includes(openName);
      if (isIcon) continue;
      
      stack.push({ name: openName, line: r });
    }
  }
}

console.log("Unclosed tags inside Admin Panel block:");
stack.forEach(t => {
  console.log(`  <${t.name}> opened on line ${t.line}`);
});
