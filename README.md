# GhostTrace

**Version 1.0.0 — launch candidate**

**Local-first CLI scanner for quick project-health and security signals.**

GhostTrace scans a project folder and reports file inventory, stack hints, credential-like patterns, duplicate files, large files, environment-file presence, dependency signals, and a heuristic health score.

GhostTrace runs locally. It does not upload source code or use telemetry.

> **Important:** GhostTrace is a heuristic project scanner—not a complete security audit, secret manager, SAST tool, or guarantee that a project is safe. Review findings and use dedicated security tools for serious audits.

## Features

- Project file inventory and total size
- Basic stack fingerprinting (Node.js, Vite, Next.js, TypeScript, Python)
- Credential-like assignment pattern checks
- AWS-style access key and private-key marker checks
- Redacted secret previews (values are not included in findings)
- Duplicate-file detection using SHA-256
- Large-file detection (500 KB+)
- Environment file presence warnings
- Dependency inventory and approximate unused-dependency hints
- Heuristic health score
- Terminal and JSON output
- Markdown report export
- Cross-version test workflow for Node.js 18, 20, 22, and 24

## Requirements

- Node.js 18 or newer

## Quick start

Clone the repository and run GhostTrace:

```bash
git clone https://github.com/ansh385/ghosttrace.git
cd ghosttrace
npm install
node bin/ghosttrace.js scan .
```

## Commands

Scan the current directory:

```bash
node bin/ghosttrace.js scan .
```

Scan a specified project:

```bash
node bin/ghosttrace.js scan ./path/to/project
```

Shortcut form:

```bash
node bin/ghosttrace.js ./path/to/project
```

Print JSON:

```bash
node bin/ghosttrace.js scan ./path/to/project --json
```

Write a Markdown report to the current working directory:

```bash
node bin/ghosttrace.js scan ./path/to/project --md
```

Show help and version:

```bash
node bin/ghosttrace.js --help
node bin/ghosttrace.js --version
```

Install the CLI command globally on your machine from a cloned repository:

```bash
npm link
ghosttrace scan ./path/to/project
```

## What the health score means

The health score is a simple, opinionated heuristic that subtracts points for detected findings. It is not a code-quality metric, security rating, or guarantee. Scores can vary with project composition and scanner limitations. Use the finding details—not the score alone—to make decisions.

## Privacy

- Scans files on the machine where it is run.
- No telemetry or network requests are made by the scanner.
- Secret values are not included in the findings preview.
- Reports can contain file paths and should be reviewed before sharing.

## Limitations

- Credential detection is pattern-based and may miss secrets or report false positives.
- Dependency usage is based on basic text matching, not full language-aware import resolution.
- Stack detection is based on file and config names.
- Duplicate detection ignores files larger than 2 MB.
- Files larger than 2 MB are skipped by text analysis.
- The health score is not a professional security or quality assessment.
- GhostTrace does not replace tests, linting, SAST, dependency auditing, or expert review.

## Development and tests

```bash
npm test
```

The test suite uses Node's built-in test runner and temporary fixture directories. CI runs the tests on supported Node.js versions.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please use synthetic credentials in tests and issues—never commit real secrets.

## License

MIT. See [LICENSE](LICENSE).
