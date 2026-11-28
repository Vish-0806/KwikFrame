import fs from 'fs';

const content = fs.readFileSync('src/client/App.tsx', 'utf8');
const regex = /className=(?:\{`([^`]+)`\}|"([^"]+)")/g;
const classes = new Set();
let match;
while ((match = regex.exec(content)) !== null) {
  const str = match[1] || match[2] || '';
  str.split(/\s+/).forEach((c) => {
    if (c && !c.includes('$') && !c.includes('{') && !c.includes('}')) {
      classes.add(c);
    }
  });
}
console.log(Array.from(classes).sort().join('\n'));
