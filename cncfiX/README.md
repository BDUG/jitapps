# cncfiX · CNCF Landscape Studio

Local-first CNCF landscape diagram builder for mapping cloud native categories, subcategories, project maturities, and architecture notes.

## Features

- **Structured CNCF Landscape Model**: Categories, subcategories, and projects with maturity levels (`graduated`, `incubating`, `sandbox`, `platform`, `non-cncf`), OSS indicator, homepage/repo links, and architecture notes.
- **Built-in CNCF Catalog & Templates**: Quick-add CNCF projects (Kubernetes, Envoy, Istio, Prometheus, OpenTelemetry, Argo, Flux, Cilium, Falco, OPA, Harbor, etc.) or start from curated landscape templates.
- **Interactive Vector Preview**: Click cards in the SVG landscape to inspect/edit them, filter by maturity or keyword, and zoom/fit the canvas.
- **Exports & Imports**: Export standalone vector **SVG** (with embedded editable project metadata), **CNCF `landscape.yml`-compatible YAML**, or editable **JSON**.
- **Suite Integration**: Shared AI chat proposals with review/undo, workspace templates, Content Hub publishing, and virtual disk/project ZIP support.


## Workspace inventory and capabilities

Use **Workspace → Tool actions → Sort items within each category** to preview natural name ordering within existing category/subcategory slots. Item IDs, classifications and links remain intact. The inventory supports maturity/name filters, numeric sorting and full filtered export.

## Format behavior and limits

- **cncfiX JSON** and **SVG** preserve the complete validated project. SVG embeds the editable project data in addition to the rendered vector landscape.
- **CNCF landscape YAML** preserves category and subcategory names plus each item's name, CNCF maturity, homepage, repository and description. It omits cncfiX item IDs, OSS flags, architecture notes, category colors, layout settings and the project subtitle. The CNCF interchange format has no `non-cncf` maturity; that value is omitted on export and imports as `sandbox`.
- **PNG** is a high-DPI rendered poster, not an editable project format. It flattens the landscape and is not accepted by Open.
- **Project ZIP** is the complete same-app native backup, with reviewed import and recovery. Use JSON or SVG for editable interchange without the suite ZIP wrapper.

The browser format check exercises JSON, SVG and YAML import → native edit → export → reopen, checks YAML's documented field losses, and decodes the rendered PNG to verify its pixels and 2× dimensions. The shared Project ZIP browser check exercises exact reviewed restoration for cncfiX.

Run `NODE_PATH="$PWD/rabbithole/codingagentlib/vscode/node_modules" CHROMIUM_PATH=/path/to/chromium node cncfiX/browser-test.cjs` from the repository root for the format check. The shared suite command `BASE_URL=http://127.0.0.1:8031 NODE_PATH="$PWD/rabbithole/codingagentlib/vscode/node_modules" CHROMIUM_PATH=/path/to/chromium node rabbithole/shared-suite/project-zip-browser-test.cjs` requires the local suite server and checks Project ZIP restoration across supported apps.
