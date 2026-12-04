// Syntax check for the game's inline <script>. Run: node check.js
const fs = require('fs'), vm = require('vm'), path = require('path');

function check(file) {
  const html = fs.readFileSync(file, 'utf8');
  const re = /<script>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    const startLine = html.slice(0, m.index + '<script>'.length).split('\n').length - 1;
    try {
      new vm.Script(m[1], { filename: path.basename(file), lineOffset: startLine });
    } catch (e) {
      const line = (e.stack.match(/:(\d+)\n/) || [])[1];
      return { message: e.message, line };
    }
  }
  return null;
}

module.exports = check;

if (require.main === module) {
  const err = check(path.join(__dirname, 'index.html'));
  if (err) {
    console.error(`Problem in index.html${err.line ? ' on line ' + err.line : ''}: ${err.message}`);
    process.exit(1);
  }
  console.log('index.html looks good');
}
