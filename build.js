const fs = require('fs');
const path = require('path');

const projectDir = __dirname;
const outputDir = path.join(projectDir, 'dist');
const assets = ['index.html', 'style.css', 'game.js'];

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });
for (const asset of assets) {
  const source = path.join(projectDir, asset);
  if (!fs.statSync(source).isFile()) throw new Error(`Build asset is not a file: ${asset}`);
  fs.copyFileSync(source, path.join(outputDir, asset));
}
console.log(`Built ${assets.length} static assets in ${outputDir}`);
