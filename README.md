<div align="center">

# GhostTrace

**Local-first CLI scanner for project health and security signals.**

Scan codebases for credential-like patterns, duplicate files, environment files, large files, dependency signals, and more — directly from your terminal.

[![Version](https://img.shields.io/badge/version-1.0.0-63e69a?style=for-the-badge)](https://github.com/ansh385/ghosttrace/releases/tag/v1.0.0)
[![Node](https://img.shields.io/badge/Node.js-18%2B-43853d?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748b?style=for-the-badge)](LICENSE)

</div>

## Why GhostTrace?

A quick local scan that gives you useful project signals without uploading your code or setting up a heavyweight tool.

- **Local-first** — scans your project on your machine.
- **Privacy-minded** — no telemetry or network requests from the scanner.
- **Fast overview** — inventory, stack hints, findings, and a heuristic health score.
- **Readable output** — terminal report, JSON output, or Markdown report.

## Features

| Check | What it does |
|---|---|
| Credential-like patterns | Flags suspicious assignments and key markers; redacts values in previews |
| Duplicate files | Finds duplicate content using SHA-256 |
| Environment files | Reports environment-file presence |
| Large files | Highlights files 500 KB or larger |
| Project fingerprint | Detects basic stack signals such as Node.js, Vite, Next.js, TypeScript, and Python |
| Dependency signals | Lists dependencies and gives approximate unused-dependency hints |
| Health score | Simple heuristic based on detected signals |
| Reports | Terminal output, JSON, and Markdown report export |

## Requirements

- Node.js 18 or newer

## Install

```bash
git clone https://github.com/ansh385/ghosttrace.git
cd ghosttrace
npm install
```

## Quick start

Scan the current project:

```bash
node bin/ghosttrace.js scan .
```

Scan another folder:

```bash
node bin/ghosttrace.js scan ./path/to/project
```

Shortcut syntax:

```bash
node bin/ghosttrace.js ./path/to/project
```

## CLI options

```bash
# Terminal report
node bin/ghosttrace.js scan .

# JSON output
node bin/ghosttrace.js scan . --json

# Write a Markdown report to ghosttrace-report.md
node bin/ghosttrace.js scan . --md

# Help and version
node bin/ghosttrace.js --help
node bin/ghosttrace.js --version
```

Optionally, link the CLI globally from the cloned repository:

```bash
npm link
ghosttrace scan ./path/to/project
```

## Example output

```text
GHOSTTRACE / LOCAL PROJECT SCAN
Project: your-project
Files: 42
Size: 320.4 KB
Stack: Node.js · TypeScript
Dependencies: 18
Git: Detected

HEALTH: 86/100

FINDINGS
- Potential exposed secrets: 0
- Duplicate file groups: 1
- Large files (500 KB+): 0
- Environment files: 1
- Possibly unused dependencies: 2
```

## What the health score means

The score is a simple heuristic that subtracts points for detected findings. It is not a code-quality metric or security rating, and it does not guarantee that a project is safe. Review the findings themselves rather than relying on the score.

## Privacy

- Scans files on the machine where it is run.
- No telemetry or network requests are made by GhostTrace.
- Secret values are not included in finding previews.
- Reports may contain file paths; review them before sharing.

## Limitations

GhostTrace is a heuristic scanner, not a full security audit or SAST tool.

- Pattern-based credential detection can miss secrets and produce false positives.
- Dependency usage is based on basic text matching, not language-aware import resolution.
- Stack detection uses file and configuration names.
- Duplicate detection ignores files larger than 2 MB.
- Files larger than 2 MB are skipped by text analysis.
- The health score is not a professional security or quality assessment.

Use GhostTrace alongside tests, linting, dependency auditing, dedicated security tools, and expert review.

## Development

```bash
npm test
```

The test suite uses Node's built-in test runner. CI checks Node.js 18, 20, 22, and 24.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Use synthetic credentials in tests and issues — never commit real secrets.

## License

MIT — see [LICENSE](LICENSE).
