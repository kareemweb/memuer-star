const ts = require('typescript');

const fileName = 'src/App.tsx';
const sourceText = require('fs').readFileSync(fileName, 'utf8');
const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);

let mainReturnStmt = null;

function findReturn(node) {
  if (node.kind === ts.SyntaxKind.ReturnStatement) {
    const parentFunc = getParentFunction(node);
    if (parentFunc && parentFunc.kind === ts.SyntaxKind.FunctionDeclaration) {
      const name = parentFunc.name ? parentFunc.name.text : '';
      if (name === 'App') {
        mainReturnStmt = node;
      }
    }
  }
  ts.forEachChild(node, findReturn);
}

function getParentFunction(node) {
  let curr = node.parent;
  while (curr) {
    if (curr.kind === ts.SyntaxKind.FunctionDeclaration || curr.kind === ts.SyntaxKind.ArrowFunction || curr.kind === ts.SyntaxKind.FunctionExpression) {
      return curr;
    }
    curr = curr.parent;
  }
  return null;
}

findReturn(sourceFile);

if (mainReturnStmt) {
  const start = sourceFile.getLineAndCharacterOfPosition(mainReturnStmt.getStart(sourceFile));
  const end = sourceFile.getLineAndCharacterOfPosition(mainReturnStmt.getEnd());
  console.log(`Main Return Statement of App is from line ${start.line + 1}:${start.character + 1} to line ${end.line + 1}:${end.character + 1}`);
} else {
  console.log("No top-level Return Statement of App found!");
}
