# App format qualification matrix

This matrix covers the 26 apps in `shared-suite/apps.js`. “Advertised formats” are summarized from the app guides; consult each guide for detailed limitations. A browser workflow is marked as observed only when the registered readiness runner executed it on 2026-12-02. That workflow result is not proof of per-format import → native edit → export → reopen fidelity. The readiness runner also exercised shared import/export/recovery paths; those do not certify every app or format. Every per-format round trip remains open until a format-specific test records those four operations and relevant content/style/formula/relationship/asset assertions.

| App | Advertised import/export and native backup formats | Selected browser workflow observed 2026-12-02 | Per-format round trip qualification |
|---|---|---|---|
| [`markiX`](../markiX/README.md) | Markdown, RST, HTML, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`formiX`](../formiX/README.md) | LaTeX, SVG, PNG, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`trackiX`](../trackiX/README.md) | CSV, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`muxiX`](../muxiX/README.md) | JSON task board | No | **Open** — no complete per-format round-trip evidence recorded |
| [`cncfiX`](../cncfiX/README.md) | JSON, SVG, PNG, ZIP | Yes (selected workflow) | **Open** — no complete per-format round-trip evidence recorded |
| [`schematiX`](../schematiX/README.md) | JSON, YAML, Mermaid, GraphML, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`mergiX`](../mergiX/README.md) | Text, binary, folder, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`rstiX`](../rstiX/README.md) | RST, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`mockiX`](../mockiX/README.md) | JSON, SVG, PNG, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`shelliX`](../shelliX/README.md) | JSON, CSV, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`colabriX`](../colabriX/README.md) | JSON, SVG, PNG, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`designiX`](../designiX/README.md) | SVG, PNG, PDF, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`photiX`](../photiX/README.md) | PNG, JPEG, WebP, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`vidiX`](../vidiX/README.md) | WebM, GIF, SVG, PNG, JSON | No | **Open** — no complete per-format round-trip evidence recorded |
| [`architex`](../architex/README.md) | JSON, YAML, Mermaid, PlantUML, draw.io, SVG, GraphML, ZIP; source import: PDF, DOCX, XLSX, PPTX, VSDX, images | No | **Open** — no complete per-format round-trip evidence recorded |
| [`graphiX`](../graphiX/README.md) | SVG, PNG, JSON, ZIP | Yes (selected workflow) | **Open** — no complete per-format round-trip evidence recorded |
| [`textiX`](../textiX/README.md) | HTML, DOCX, PDF, Markdown, JSON, ZIP | Yes (selected workflow) | **Open** — no complete per-format round-trip evidence recorded |
| [`sheetiX`](../sheetiX/README.md) | XLSX, CSV, JSON, ZIP | Yes (selected workflow) | **Open** — no complete per-format round-trip evidence recorded |
| [`codeiX`](../codeiX/README.md) | HTML, CSS, JS, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`appiX`](../appiX/README.md) | HTML, CSS, JS, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`automatextiX`](../automatextiX/README.md) | JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`reportiX`](../reportiX/README.md) | HTML, Markdown, PDF, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`presentiX`](../presentiX/README.md) | PPTX, SVG, PNG, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`sketchiX`](../sketchiX/README.md) | JSON, SVG, PNG, Mermaid, PlantUML, draw.io, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`mindiX`](../mindiX/README.md) | JSON, Markdown, OPML, SVG, PNG, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |
| [`projectiX`](../projectiX/README.md) | MS Project XML, XLSX, SVG, draw.io, JSON, ZIP | No | **Open** — no complete per-format round-trip evidence recorded |

## Qualification rule

A format can move from **Open** only when a repeatable, app-specific check identifies the fixture and format, imports it, edits through the native editor, exports it, reopens the export, and asserts the supported semantics. For lossy formats, the test and app guide must enumerate the expected omissions. Native project ZIP/JSON backups and interchange formats are separate rows in detailed evidence, even where summarized above. Browser-runner success alone does not close any format row.

## Observed runner scope

The selected readiness command run on 2026-12-02 completed 9 workflows with 0 failures: shared inventory fields, inventory, capabilities, recovery and project ZIP, plus cncfiX, graphiX, textiX and sheetiX. It is selected-workflow evidence only; it does not exercise each advertised format or all 26 app-specific editors. The machine report was written to `/tmp/app-readiness-rq3-current.json` and is a local temporary artifact, so this repository matrix intentionally retains only the directly observed summary.
