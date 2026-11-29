#!/usr/bin/env node
import { scanProject } from '../src/scan.js';
import { renderTerminal, renderMarkdown } from '../src/report.js';
import { writeFile } from 'node:fs/promises';

const args = process.argv.slice(2);\n\nif (args.includes('--version') || args.includes('-v')) {\n  console.log('ghosttrace 1.0.0');\n  process.exit(0);\n}
if (args.includes('--help') || args.includes('help')) {
  console.log(`GhostTrace — local project health scanner

Usage:
  ghosttrace scan [path] [--json] [--md]
  ghosttrace [path] (shortcut for scan)

Options:
  --json   Print JSON report
  --md     Write ghosttrace-report.md
  --help   Show this help`);
  process.exit(0);
}

const command = args[0] ?? 'scan';
const isShortcut = command !== 'scan' && !command.startsWith('--');
const target = isShortcut ? command : (args[1] && !args[1].startsWith('--') ? args[1] : '.');
const flags = new Set(args.filter(arg => arg.startsWith('--')));

try {
  const result = await scanProject(target);
  if (flags.has('--json')) console.log(JSON.stringify(result, null, 2));
  else console.log(renderTerminal(result));
  if (flags.has('--md')) {
    await writeFile('ghosttrace-report.md', renderMarkdown(result), 'utf8');
    console.log('\nSaved ghosttrace-report.md');
  }
} catch (error) {
  console.error(`GhostTrace error: ${error.message}`);
  process.exit(1);
}
