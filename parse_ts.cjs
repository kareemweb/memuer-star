const ts = require('typescript');

const fileName = 'src/App.tsx';
const program = ts.createProgram([fileName], {
  jsx: ts.JsxEmit.ReactJSX,
  target: ts.ScriptTarget.ESNext,
  noEmit: true,
  skipLibCheck: true,
  moduleResolution: ts.ModuleResolutionKind.NodeJs
});

const diagnostics = ts.getPreEmitDiagnostics(program);

const filtered = diagnostics.filter(diag => diag.file && diag.file.fileName.includes('src/App.tsx'));

console.log(`Found ${filtered.length} diagnostics for src/App.tsx:`);
filtered.forEach(diag => {
  const message = ts.flattenDiagnosticMessageText(diag.messageText, '\n');
  const { line, character } = diag.file.getLineAndCharacterOfPosition(diag.start);
  console.log(`Line ${line + 1}, Col ${character + 1}: Error code TS${diag.code}: ${message}`);
});
