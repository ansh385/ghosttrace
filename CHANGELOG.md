# Changelog

## 1.0.0 — Launch candidate

- Local project inventory and size reporting
- Basic stack fingerprinting for Node.js, Vite, Next.js, TypeScript, and Python
- Pattern-based credential checks with redacted previews
- AWS-style key and private-key marker checks
- SHA-256 duplicate-file detection
- Large-file detection
- Environment-file presence warnings
- Approximate dependency inventory and unused-dependency hints
- Heuristic project-health score
- Terminal, JSON, and Markdown reports
- CLI help and version flags
- Automated test suite and CI matrix for Node.js 18, 20, 22, and 24

### Known limitations

GhostTrace is heuristic and does not provide comprehensive security analysis, language-aware import resolution, or a guarantee that a project is safe.