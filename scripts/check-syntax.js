// Vérifie la syntaxe de tous les fichiers .js de src/ avec @babel/parser (comme avant chaque livraison).
// Utilisation : node scripts/check-syntax.js
const fs = require("fs");
const path = require("path");
const parser = require("@babel/parser");

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".js")) files.push(p);
  }
})(path.join(__dirname, "..", "src"));

let errors = 0;
for (const f of files) {
  try {
    parser.parse(fs.readFileSync(f, "utf8"), { sourceType: "module", plugins: ["jsx"] });
  } catch (e) {
    errors++;
    console.log(`❌ ${path.relative(process.cwd(), f)} : ${e.message}`);
  }
}
console.log(errors ? `${errors} fichier(s) en erreur sur ${files.length}` : `✅ Syntaxe OK (${files.length} fichiers)`);
process.exit(errors ? 1 : 0);
