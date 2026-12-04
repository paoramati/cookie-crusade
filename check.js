const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sourceDir = path.join(__dirname, "src");
const files = fs.readdirSync(sourceDir).filter((name) => name.endsWith(".js")).sort();
for (const file of files) {
  try {
    new vm.Script(fs.readFileSync(path.join(sourceDir, file), "utf8"), { filename: file });
  } catch (error) {
    console.error(`${file}: ${error.message}`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(`Syntax OK (${files.length} source files)`);
