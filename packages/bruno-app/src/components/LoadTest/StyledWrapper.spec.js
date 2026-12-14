import fs from 'fs';
import path from 'path';

// A missing "}" in the stylesheet nests every later rule inside the previous one,
// and the whole Load Test screen loses its styles without any error.
describe('LoadTest stylesheet', () => {
  it('has balanced braces, with every top-level rule at the top level', () => {
    const source = fs.readFileSync(path.resolve('src/components/LoadTest/StyledWrapper.js'), 'utf8');
    const css = source.replace(/\$\{\(props\) => [^}]*\}/g, 'x');
    let depth = 0;
    const misplaced = [];
    css.split('\n').forEach((line, index) => {
      if (/^ {2}[.&@a-z]/.test(line) && line.trimEnd().endsWith('{') && depth !== 0) misplaced.push(index + 1);
      depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    });
    expect(misplaced).toEqual([]);
    expect(depth).toBe(0);
  });
});
