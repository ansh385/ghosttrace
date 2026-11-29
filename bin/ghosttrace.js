#!/usr/bin/env node
import { scanProject } from '../src/scan.js';
import { renderTerminal, renderMarkdown } from '../src/report.js';
import { writeFile } from 'node:fs/promises';

const args = process.argv.slice(2);
const command = args[0] ?? 'scan';
const target = args[1] ?? '.';
const flags = new Set(args.slice(2));

if (command === '--help' || command === 'help') {
  console.log(`GhostTrace — local project health scanner

Usage:
  ghosttrace scan [path] [--json] [--md]

Options:
  --json   Print JSON report
  --md     Write ghosttrace-report.md
  --help   Show this help`);
  process.exit(0);
}
if (command !== 'scan') {
  console.error(`Unknown command: ${command}\nRun ghosttrace --help.`);
  process.exit(2);
}
try {
  const result = await scanProject(target);
  if (flags.has('--json')) console.log(JSON.stringify(result, null, 2));
  else console.log(renderTerminal(result));
  if (flags.has('--md')) {
    await writeFile('ghosttrace-report.md', renderMarkdown(result), 'utf8');
    console.log('\nSaved ghosttrace-report.md');
  }
} catch (error) {
  console.error(`GhostTrace failed: ${error.message}`);
  process.exit(1);
}
