import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', 'vendor', 'venv', '.venv']);
const SOURCE_EXTENSIONS = /\.(js|jsx|ts|tsx|py|java|c|cpp|h|cs|go|rs|php|vue|svelte)$/i;

async function walk(root, dir, out) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(root, full, out);
    else if (entry.isFile()) {
      const stat = await fs.stat(full);
      out.push({ path: path.relative(root, full).split(path.sep).join('/'), full, size: stat.size });
    }
  }
}

export async function scanProject(input = '.') {
  const root = path.resolve(input);
  let rootStat;
  try { rootStat = await fs.stat(root); }
  catch (error) {
    if (error.code === 'ENOENT') throw new Error('Project path does not exist.');
    if (error.code === 'EACCES') throw new Error('Access denied to project path.');
    throw new Error('Unable to access project path.');
  }
  if (!rootStat.isDirectory()) throw new Error('Target path is not a directory.');

  const files = [];
  await walk(root, root, files);
  const paths = files.map(file => file.path);
  const contents = new Map();
  for (const file of files) {
    if (file.size > 2_000_000) continue;
    if (/\.(js|jsx|ts|tsx|json|md|css|html|py|env|yaml|yml|java|c|cpp|h|cs|go|rs|php|vue|svelte)$/i.test(file.path)) {
      try { contents.set(file.path, await fs.readFile(file.full, 'utf8')); } catch {}
    }
  }

  const secrets = [];
  const secretPattern = /(?:api[_-]?key|secret|token|password|passwd|credential|private[_-]?key)\s*[:=]\s*["']([^"']{8,})["']|(?:api[_-]?key|secret|token|password|passwd|credential|private[_-]?key)\s*[:=]\s*([^\s"'\x60;,]{8,})/ig;
  for (const [file, text] of contents) {
    if (/\.env\.(example|sample)$/i.test(file) || /(?:^|\/)example\.(?:js|ts)$/i.test(file)) continue;
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/pattern|regexp|regex/i.test(line)) continue;
      secretPattern.lastIndex = 0;
      const match = secretPattern.exec(line);
      if (!match) continue;
      const value = (match[1] || match[2] || '').trim();
      if (/^(?:your[_-]?|replace[_-]?me|placeholder|example|test|dummy|fake|changeme|xxxx)/i.test(value)) continue;
      if (/^(?:true|false|null|undefined)$/i.test(value)) continue;
      secrets.push({ file, line: i + 1, type: 'Possible credential assignment', preview: 'Credential-like assignment detected (value redacted)' });
    }
  }

  for (const [file, text] of contents) {
    if (/\.env\.(example|sample)$/i.test(file)) continue;
    const patterns = [
      { regex: /AKIA[0-9A-Z]{16}/g, type: 'Possible AWS access key' },
      { regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, type: 'Private key material' }
    ];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.regex.exec(text))) {
        const line = text.slice(0, match.index).split('\n').length;
        if (!secrets.some(item => item.file === file && item.line === line)) {
          secrets.push({ file, line, type: pattern.type, preview: 'Sensitive pattern detected (value redacted)' });
        }
      }
    }
  }

  const hashes = new Map();
  for (const file of files) {
    if (!file.size || file.size > 2_000_000) continue;
    const hash = crypto.createHash('sha256').update(await fs.readFile(file.full)).digest('hex');
    const group = hashes.get(hash) || [];
    group.push(file.path);
    hashes.set(hash, group);
  }
  const duplicateFiles = [...hashes.values()].filter(group => group.length > 1);
  const largeFiles = files.filter(file => file.size >= 512_000).map(file => ({ path: file.path, size: file.size }));
  let pkg = {};
  try { pkg = JSON.parse(contents.get('package.json') || '{}'); } catch {}
  const dependencies = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const sourceContents = [...contents.entries()].filter(([file]) => SOURCE_EXTENSIONS.test(file)).map(([, text]) => text);
  const unusedDependencies = Object.keys(dependencies).filter(name => !sourceContents.some(text => text.includes(name)));
  const envFiles = files.filter(file => file.path.split('/').at(-1).startsWith('.env') && !/\.(example|sample)$/i.test(file.path)).map(file => file.path);
  const gitDetected = await fs.access(path.join(root, '.git')).then(() => true).catch(() => false);
  const sourceFiles = files.filter(file => SOURCE_EXTENSIONS.test(file.path)).length;

  const findings = [
    { label: 'Possible exposed secrets', count: secrets.length },
    { label: 'Duplicate file groups', count: duplicateFiles.length },
    { label: 'Large files (500 KB+)', count: largeFiles.length },
    { label: 'Environment files', count: envFiles.length },
    { label: 'Possibly unused dependencies', count: unusedDependencies.length },
    { label: 'Source files', count: sourceFiles }
  ];
  const penalties = Math.min(35, secrets.length * 15) + Math.min(10, duplicateFiles.length * 3) + Math.min(10, largeFiles.length * 2) + Math.min(10, envFiles.length * 5) + Math.min(15, unusedDependencies.length * 2);
  const emptyProjectPenalty = files.length === 0 ? 25 : 0;
  const healthScore = Math.max(0, 100 - penalties - emptyProjectPenalty);
  const stack = [];
  if (paths.includes('package.json')) stack.push('Node.js');
  if (paths.some(file => file.includes('vite.config.'))) stack.push('Vite');
  if (paths.some(file => file.includes('next.config.'))) stack.push('Next.js');
  if (paths.includes('tsconfig.json')) stack.push('TypeScript');
  if (paths.includes('requirements.txt') || paths.includes('pyproject.toml')) stack.push('Python');

  return {
    scannedAt: new Date().toISOString(), root, projectName: pkg.name || path.basename(root),
    files: files.length, sourceFiles, totalBytes: files.reduce((sum, file) => sum + file.size, 0),
    stack, dependencies: Object.keys(dependencies).length, gitDetected, healthScore, findings,
    secrets, unresolvedImports: [], unusedDependencies, duplicateFiles, largeFiles, envFiles
  };
}