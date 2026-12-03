const fs = require('fs');
const path = require('path');
const base64Data = process.argv[2];
const baseDir = process.argv[3] || '.';
const files = JSON.parse(Buffer.from(base64Data, 'base64').toString('utf8'));
for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.resolve(baseDir, relPath);
  fs.nkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  console.log('Wrote: ' + relPath);
}