# 👻 GhostTrace

**A local-first CLI that gives developers quick project-health signals.**

GhostTrace scans a directory and summarizes its structure, possible credential-like strings, duplicate files, large files, environment files, and dependencies. It runs locally—your code is not uploaded.

> ⚠️ This is an early MVP. Findings are heuristic, may be false positives, and are not a substitute for a dedicated security scanner.

![GhostTrace terminal demo](assets/ghosttrace-demo.svg)

## Features

- 🧭 Project and stack fingerprinting
- 🔎 Heuristic credential-pattern detection
- 📦 Dependency inventory and possible unused dependency hints
- 🗂 Duplicate-file detection
- 📏 Large-file detection
- 🔐 Environment-file presence warning
- 📊 Simple project health score
- 📄 Terminal, JSON, and Markdown output

## Requirements

- Node.js 18+

## Install / run

Clone the repository:

```bash
git clone https://github.com/ansh385/ghosttrace.git
cd ghosttrace
npm install
```

Run it directly:

```bash
node ./bin/ghosttrace.js scan .
```

Install the command locally:

```bash
npm link
ghosttrace scan /path/to/project
```

## Output modes

```bash
ghosttrace scan ./project
ghosttrace scan ./project --json
ghosttrace scan ./project --md
```

- `--json` prints a machine-readable report.
- `--md` saves `ghosttrace-report.md` in the current directory.

## Example output

```text
GHOSTTRACE / LOCAL PROJECT SCAN
--------------------------------
Project: sample-app
Files: 84
Size: 1.9 MB
Stack: Node.js, Vite
Dependencies: 12
Git: Detected

HEALTH: 88/100

FINDINGS
- Possible exposed secrets: 0
- Duplicate file groups: 1
- Large files (500 KB+): 1
- Environment files: 1
- Possibly unused dependencies: 2
```

## Privacy

GhostTrace scans files on your machine. It does not upload source code or use telemetry. Review generated reports before sharing: they can contain paths and snippets of suspicious lines.

## Limitations

- Secret checks are pattern-based and can miss secrets or flag harmless text.
- Dependency usage checks are approximate.
- Health score is a simple indicator, not an objective measure of quality.
- It does not replace tests, linting, SAST, or a professional security review.

## Roadmap

- [ ] More robust secret patterns and safer report redaction
- [ ] Import resolution checks
- [ ] Language-aware dependency analysis
- [ ] Configurable scan rules
- [ ] Baseline / ignore file
- [ ] HTML report
- [ ] Better fixtures and test coverage

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and feature ideas are welcome.

## License

MIT
