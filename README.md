# NodeEasy — Codebase Intelligence & Dependency Mapper

> Interactive visual codebase dependency map, blast radius calculator, and circular dependency detector — built as both a **Right-Side VS Code Extension** and a **Next.js Web Workspace** with native **Local Project & Multi-Language Scanning**.

![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.90.0-007ACC?logo=visualstudiocode)
![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![React Flow](https://img.shields.io/badge/%40xyflow%2Freact-12-06B6D4)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v3-38BDF8?logo=tailwindcss)

---

## 📖 Overview

Modern codebases—especially AI-assisted repositories—grow faster than developers can manually trace by reading files one by one. **NodeEasy** turns any open VS Code workspace or local directory into an interactive dependency graph so you can immediately answer:

- **Which file calls or imports which file?**
- **What is the downstream blast radius if I edit or refactor this module?**
- **Where are circular dependency loops hiding?**
- **What is the overall architecture (Pages, Components, Hooks, APIs, Utils, Types)?**

Instead of guessing file relationships with an LLM, NodeEasy parses source files deterministically and renders an interactive graph right beside your code editor.

---

## 📸 Screenshots

### 1. Redesigned Architectural Dependency Graph
![NodeEasy Dependency Graph](docs/screenshots/01-dependency-graph-redesigned.png)

### 2. Impact Inspector & Viewport Auto-Fit
![NodeEasy Impact Inspector](docs/screenshots/02-impact-inspector-redesigned.png)

### 3. Horizontal Layout & Linked-Only Filter (`Imports` Tab)
![NodeEasy Horizontal Linked View](docs/screenshots/04-linked-and-imports-redesigned.png)

### 4. VS Code Right-Side Split View (`ViewColumn.Beside`)
![NodeEasy VS Code Split View](docs/screenshots/03-split-editor-and-graph.jpg)

---

## ✨ Key Features

### 1. Native VS Code Extension (Right-Side Split & Sidebar)
- **Split-View Canvas (`ViewColumn.Beside`)**: Opens the dependency map on the right side of VS Code while keeping your source editor on the left.
- **Secondary / Activity Sidebar (`nodeeasy.webviewView`)**: Dockable webview panel accessible from the Activity Bar or Secondary Sidebar.
- **Live Active Editor Tracking**: Switching tabs in VS Code automatically highlights the active file node, its direct dependencies, and its downstream impact in the graph.
- **Click-to-Open Navigation**: Clicking any node in the canvas, file explorer, or blast radius list opens that file directly in VS Code (`ViewColumn.One`).
- **Auto-Refresh on Save**: Saving `.ts`, `.tsx`, `.js`, `.jsx`, `.py`, `.vue`, `.svelte`, `.mjs`, or `.cjs` files automatically refreshes the graph.
- **Dynamic Workspace & Folder Switching**: Automatically detects the currently open VS Code workspace (or crawls upward to the nearest `package.json`, `tsconfig.json`, `pyproject.toml`, `requirements.txt`, or `.git` root) and provides a **Switch Folder** picker to inspect any folder on disk.

### 2. Architectural Dark UI & Interactive Graph
- **Restrained Neutral Workbench**: Matte obsidian canvas (`#0B0B0C`), `#121214` structural panels, crisp `1px solid #27272A` hairlines, sharp `4px–6px` developer radii, and a single signal-blue accent (`#38BDF8`) reserved for selection, focus, and primary actions.
- **React Flow + Dagre Auto-Layout**: Built on `@xyflow/react` v12 and `@dagrejs/dagre` with automatic viewport fitting (`ResizeObserver` + layout sync), **All / Linked** isolation filter, **Vertical (`TB`) / Horizontal (`LR`)** segmented switch, compact shelf packing for isolated files, and a live minimap.
- **Custom File Nodes (`FileNode.tsx`)**: Each node card shows:
  - Category indicator (`Component`, `Page`, `Hook`, `API`, `Utility`, `Types`, `Config`, `Style`, `Module`)
  - Blast impact percentage (`Low`, `Moderate`, `Critical`)
  - Filename and directory path
  - Tabular line count, export count (`exp`), inbound dependents (`in`), and outbound imports (`out`)

### 3. Slide-Over Inspector Drawer (`InspectorDrawer.tsx`)
Selecting any file node opens a 4-tab inspector:
1. **Impact**: Computes transitive downstream dependents using BFS (`computeBlastRadius`), showing the overall codebase impact percentage, direct dependents, and full ripple list with hop depths.
2. **Imports**: Displays outbound imports (distinguishing `local` modules vs. external `pkg` packages and imported specifiers), exported symbols, and declared functions.
3. **Source**: Built-in line-numbered source code viewer with one-click copy.
4. **Summary**: Deterministic module topology summary (module role, fan-in/fan-out counts, exports, functions, and coupling risk note).

### 4. Local Project & Multi-Language Parser (+1 Feature)
Beyond public GitHub repositories, NodeEasy parses **private local codebases directly on your machine**:
- **VS Code Direct Workspace Scanner**: Zero-setup `fs` traversal skipping `node_modules`, `.git`, `.next`, `dist`, `build`, `out`, `.turbo`, `.cache`, `coverage`, `__pycache__`, `.venv`, `venv`, and `env`.
- **Web App Dual Ingestion (`ScanModal.tsx`)**:
  - **Local Directory Path** via `/api/scan-local`
  - **Browser Directory Picker** via the HTML5 File System Access API (`window.showDirectoryPicker()`)
  - **Public GitHub Repository** via `/api/scan-github`
- **Multi-Language & Path Resolution**:
  - Extracts ES `import`, `import type`, dynamic `import(...)`, CommonJS `require(...)`, exports, and functions across **TypeScript, JavaScript, Vue, and Svelte**.
  - Extracts `from ... import ...`, `import ...`, `def`, and `class` definitions across **Python (`.py`)**.
  - Resolves relative paths (`./`, `../`), path aliases (`@/`, `~/`), root-relative paths (`src/`), Python dotted modules, and index barrels.
- **Circular Dependency Detection**: Uses DFS (`detectCircularDependencies`) to flag cyclic import loops (`A -> B -> A`) in rose/red across both the header counter and animated graph edges.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Host ["VS Code Extension Host (src/extension.ts)"]
        Walk["Recursive Workspace Scanner (fs)"]
        Parser["Universal Source Parser (TS/JS/PY/Vue/Svelte)"]
        Graph["Graph Builder, Blast Radius & Cycle Detector"]
        Events["Editor & Save Listeners"]
    end

    subgraph Webview ["Right-Side Webview (src/webview/App.tsx)"]
        Explorer["FileExplorer Sidebar"]
        Canvas["DependencyCanvas (@xyflow/react + dagre)"]
        Inspector["InspectorDrawer (Impact / Imports / Source / Summary)"]
    end

    Walk --> Parser --> Graph
    Graph -->|"postMessage: SET_GRAPH"| Canvas
    Events -->|"postMessage: SELECT_ACTIVE_FILE"| Canvas
    Canvas -->|"postMessage: OPEN_FILE"| Host
```

---

## 📂 Project Structure

```text
NodeEasy/
├── dist/                               # Compiled VS Code extension & webview bundles (esbuild + Tailwind)
├── resources/
│   └── icon.svg                        # Extension Activity Bar & panel icon
├── src/
│   ├── extension.ts                    # VS Code extension entry point, workspace scanner & IPC bridge
│   ├── webview/
│   │   ├── index.tsx                   # React root mount for VS Code Webview
│   │   └── App.tsx                     # VS Code Webview workspace shell & postMessage bridge
│   ├── app/
│   │   ├── api/
│   │   │   ├── scan-local/route.ts     # Next.js API route for local directory scanning
│   │   │   └── scan-github/route.ts    # Next.js API route for GitHub tree + raw file analysis
│   │   ├── globals.css                 # Dark theme variables, React Flow overrides & edge animations
│   │   ├── layout.tsx                  # Next.js root layout
│   │   └── page.tsx                    # Standalone Next.js web workspace
│   ├── components/
│   │   ├── BrandMark.tsx               # Custom geometric node-graph SVG mark
│   │   ├── canvas/
│   │   │   ├── DependencyCanvas.tsx    # React Flow canvas, ViewportSync, Linked/All & TB/LR controls
│   │   │   └── FileNode.tsx            # Sharp architectural file card with impact & degree metrics
│   │   ├── modals/
│   │   │   └── ScanModal.tsx           # Local path, File System Access API & GitHub ingestion modal
│   │   └── panels/
│   │       ├── FileExplorer.tsx        # Collapsible file index with search & category filters
│   │       ├── Header.tsx              # Standalone web header with tabular project metrics
│   │       └── InspectorDrawer.tsx     # 4-tab node inspector (Impact, Imports, Source, Summary)
│   ├── lib/
│   │   ├── analyzer/
│   │   │   └── graph-builder.ts        # Categorizer, path resolver, BFS blast radius & DFS cycle detector
│   │   ├── layout/
│   │   │   └── dagre-layout.ts         # Dagre TB/LR hierarchical graph positioning
│   │   ├── parser/
│   │   │   └── universal-parser.ts     # Regex/AST extraction for TS/JS/Python/Vue/Svelte
│   │   ├── demo-data.ts                # Fallback demo architecture graph
│   │   └── utils.ts                    # Classname & byte formatting helpers
│   └── types/
│       └── analyzer.ts                 # Shared TypeScript interfaces for nodes, edges & metrics
├── esbuild.config.mjs                  # Dual esbuild (extension + webview) & Tailwind CLI build script
├── next.config.ts                      # Next.js configuration
├── tailwind.config.ts                  # Custom dark theme palette configuration
├── tsconfig.json                       # TypeScript configuration
└── package.json                        # Extension manifest, commands, views & npm scripts
```

---

## 🚀 Installation & Usage

### Prerequisites
- **Node.js** 18+
- **VS Code** `^1.90.0` (for the extension)

### 1. Install Dependencies
```bash
npm install
```

### 2. Build & Package the VS Code Extension
```bash
# Build dist/extension.js, dist/webview.js, and dist/webview.css
npm run build:extension

# Package into a .vsix installer
npm run package

# Install into VS Code
code --install-extension node-easy-0.1.0.vsix --force
```

### 3. Using NodeEasy in VS Code
1. Open any TypeScript, JavaScript, Python, Vue, or Svelte project in VS Code.
2. Open the dependency map on the right side using any of these methods:
   - Click the **NodeEasy hierarchy icon** in the top-right editor title bar.
   - Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) and run **`NodeEasy: Open Dependency Graph on Right`**.
   - Open the **NodeEasy Graph** container from the Activity Bar / Secondary Sidebar.
3. Available Commands:
   - `nodeeasy.openBeside` — *NodeEasy: Open Dependency Graph on Right*
   - `nodeeasy.refresh` — *NodeEasy: Refresh Dependency Graph*
   - `nodeeasy.chooseFolder` — Select a different local folder to visualize

### 4. Running the Standalone Web App (Optional)
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser and click **Scan Project** to analyze a local directory path, pick a folder in-browser, or enter a public GitHub repository (`owner/repo`).

---

## 🛠️ Scripts Reference

| Script | Command | Description |
| :--- | :--- | :--- |
| `build:extension` | `node esbuild.config.mjs` | Compiles VS Code extension host, React webview bundle, and Tailwind CSS |
| `watch:extension` | `node esbuild.config.mjs --watch` | Watches and rebuilds extension & webview during development |
| `package` | `vsce package --no-dependencies` | Packages the compiled extension into `node-easy-0.1.0.vsix` |
| `dev` | `next dev` | Starts the Next.js standalone web workspace |
| `build` | `next build` | Builds the Next.js web application for production |
| `lint` | `next lint` | Runs Next.js ESLint checks |
