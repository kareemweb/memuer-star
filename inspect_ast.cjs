const ts = require('typescript');

const fileName = 'src/App.tsx';
const sourceText = require('fs').readFileSync(fileName, 'utf8');
const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);

// Find the node at character offset corresponding to line 10505, col 7
const lines = sourceText.split('\n');
let offset = 0;
for (let i = 0; i < 10504; i++) {
  offset += lines[i].length + 1;
}
offset += 6; // col 7 (0-indexed 6)

console.log(`Target offset for line 10505 is ${offset}. Character there is: "${sourceText[offset]}"`);

function findNodeAt(node, pos) {
  if (pos >= node.getStart(sourceFile) && pos < node.getEnd()) {
    let narrowest = node;
    ts.forEachChild(node, child => {
      const res = findNodeAt(child, pos);
      if (res) narrowest = res;
    });
    return narrowest;
  }
  return null;
}

const targetNode = findNodeAt(sourceFile, offset);
if (targetNode) {
  let current = targetNode;
  const path = [];
  while (current) {
    path.push(current);
    current = current.parent;
  }
  console.log("AST Parent Hierarchy:");
  path.reverse().forEach(n => {
    const kindName = ts.SyntaxKind[n.kind];
    const start = sourceFile.getLineAndCharacterOfPosition(n.getStart(sourceFile));
    const end = sourceFile.getLineAndCharacterOfPosition(n.getEnd());
    console.log(`  ${kindName} (Lines ${start.line + 1}:${start.character + 1} - ${end.line + 1}:${end.character + 1})`);
  });
} else {
  console.log("No node found at offset.");
}
