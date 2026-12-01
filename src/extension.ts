import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";
import { parseSourceCode } from "./lib/parser/universal-parser";
import { buildCodebaseGraph } from "./lib/analyzer/graph-builder";
import { getDemoProject } from "./lib/demo-data";
import { AnalysisResult, FileMetric } from "./types/analyzer";

let currentPanel: vscode.WebviewPanel | undefined = undefined;
let currentWebviewView: vscode.WebviewView | undefined = undefined;
let userChosenFolder: string | null = null;
let currentActiveRoot: string | null = null;

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  ".turbo",
  ".cache",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  "env",
]);

const ALLOWED_EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".py",
  ".vue",
  ".svelte",
  ".mjs",
  ".cjs",
]);

export function activate(context: vscode.ExtensionContext) {
  console.log("NodeEasy: Active workspace scanner activated.");

  // 1. Command: Open Dependency Graph on Right (ViewColumn.Beside)
  const openBesideCmd = vscode.commands.registerCommand(
    "nodeeasy.openBeside",
    async () => {
      const column = vscode.ViewColumn.Beside;

      if (currentPanel) {
        currentPanel.reveal(column);
      } else {
        currentPanel = vscode.window.createWebviewPanel(
          "nodeeasyGraph",
          "NodeEasy: Dependency Graph",
          column,
          {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [
              vscode.Uri.file(path.join(context.extensionPath, "dist")),
              vscode.Uri.file(path.join(context.extensionPath, "resources")),
            ],
          }
        );

        currentPanel.iconPath = vscode.Uri.file(
          path.join(context.extensionPath, "resources", "icon.svg")
        );

        currentPanel.webview.html = getWebviewContent(
          currentPanel.webview,
          context.extensionUri
        );

        currentPanel.onDidDispose(
          () => {
            currentPanel = undefined;
          },
          null,
          context.subscriptions
        );

        currentPanel.webview.onDidReceiveMessage(
          (message) => handleWebviewMessage(message),
          undefined,
          context.subscriptions
        );
      }

      await scanAndSendGraph(currentPanel.webview);
    }
  );

  // 2. WebviewView Provider for the Right Secondary Sidebar
  const viewProvider: vscode.WebviewViewProvider = {
    resolveWebviewView(webviewView) {
      currentWebviewView = webviewView;
      webviewView.webview.options = {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.file(path.join(context.extensionPath, "dist")),
          vscode.Uri.file(path.join(context.extensionPath, "resources")),
        ],
      };

      webviewView.webview.html = getWebviewContent(
        webviewView.webview,
        context.extensionUri
      );

      webviewView.webview.onDidReceiveMessage(
        (message) => handleWebviewMessage(message),
        undefined,
        context.subscriptions
      );

      scanAndSendGraph(webviewView.webview);
    },
  };

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("nodeeasy.webviewView", viewProvider)
  );

  // 3. Command: Refresh
  const refreshCmd = vscode.commands.registerCommand("nodeeasy.refresh", async () => {
    await refreshAllWebviews();
  });

  // 4. Command: Select / Switch Project Folder
  const chooseFolderCmd = vscode.commands.registerCommand(
    "nodeeasy.chooseFolder",
    async () => {
      const uri = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: "Select Project to Visualize",
      });

      if (uri && uri[0]) {
        userChosenFolder = uri[0].fsPath;
        currentActiveRoot = userChosenFolder;
        await refreshAllWebviews();
      }
    }
  );

  // 5. Watch for workspace folder changes in VS Code
  const onWorkspaceChanged = vscode.workspace.onDidChangeWorkspaceFolders(async () => {
    userChosenFolder = null; // reset to use currently opened workspace
    currentActiveRoot = null;
    await refreshAllWebviews();
  });

  // 6. Track active editor switch
  const activeEditorChange = vscode.window.onDidChangeActiveTextEditor(async (editor) => {
    if (!editor) return;
    const docUri = editor.document.uri;

    // Check if document belongs to a workspace folder
    const folder = vscode.workspace.getWorkspaceFolder(docUri);
    if (folder && folder.uri.fsPath !== currentActiveRoot && !userChosenFolder) {
      currentActiveRoot = folder.uri.fsPath;
      await refreshAllWebviews();
      return;
    }

    if (currentActiveRoot) {
      const relPath = path.relative(currentActiveRoot, docUri.fsPath).replace(/\\/g, "/");
      notifyWebviews({
        type: "SELECT_ACTIVE_FILE",
        filePath: relPath,
      });
    }
  });

  // 7. Auto-rescan on file save
  const onSave = vscode.workspace.onDidSaveTextDocument((doc) => {
    const ext = path.extname(doc.fileName).toLowerCase();
    if (ALLOWED_EXTS.has(ext)) {
      refreshAllWebviews();
    }
  });

  context.subscriptions.push(
    openBesideCmd,
    refreshCmd,
    chooseFolderCmd,
    onWorkspaceChanged,
    activeEditorChange,
    onSave
  );
}

/**
 * Dynamically resolves the currently active project folder in VS Code
 */
function resolveCurrentProjectFolder(): string | null {
  // If user manually chose a folder via picker
  if (userChosenFolder && fs.existsSync(userChosenFolder)) {
    return userChosenFolder;
  }

  // 1. Active editor document workspace folder
  if (vscode.window.activeTextEditor) {
    const docUri = vscode.window.activeTextEditor.document.uri;
    const folder = vscode.workspace.getWorkspaceFolder(docUri);
    if (folder && fs.existsSync(folder.uri.fsPath)) {
      return folder.uri.fsPath;
    }
  }

  // 2. First workspace folder open in VS Code
  const folders = vscode.workspace.workspaceFolders;
  if (folders && folders.length > 0 && fs.existsSync(folders[0].uri.fsPath)) {
    return folders[0].uri.fsPath;
  }

  // 3. Fallback: crawl up directory tree from active editor file to find project root
  if (vscode.window.activeTextEditor) {
    const activePath = vscode.window.activeTextEditor.document.uri.fsPath;
    let curr = path.dirname(activePath);
    while (curr && curr !== path.parse(curr).root) {
      if (
        fs.existsSync(path.join(curr, "package.json")) ||
        fs.existsSync(path.join(curr, "tsconfig.json")) ||
        fs.existsSync(path.join(curr, "pyproject.toml")) ||
        fs.existsSync(path.join(curr, "requirements.txt")) ||
        fs.existsSync(path.join(curr, ".git"))
      ) {
        return curr;
      }
      curr = path.dirname(curr);
    }
    return path.dirname(activePath);
  }

  return null;
}

/**
 * Recursive file scanner
 */
function walkProjectFiles(
  dir: string,
  rootDir: string,
  filesList: { fullPath: string; relPath: string }[],
  depth = 0
) {
  if (depth > 12) return;
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    return;
  }

  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".env") continue;
    if (IGNORED_DIRS.has(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkProjectFiles(fullPath, rootDir, filesList, depth + 1);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (ALLOWED_EXTS.has(ext)) {
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
        filesList.push({ fullPath, relPath });
      }
    }
  }
}

/**
 * Handle incoming messages from the React Webview
 */
async function handleWebviewMessage(message: any) {
  switch (message.type) {
    case "OPEN_FILE": {
      const rootDir = resolveCurrentProjectFolder();
      if (!rootDir) return;

      const fullPath = path.join(rootDir, message.filePath);
      if (fs.existsSync(fullPath)) {
        try {
          const doc = await vscode.workspace.openTextDocument(fullPath);
          await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
        } catch (err) {
          vscode.window.showErrorMessage(`Failed to open file: ${message.filePath}`);
        }
      }
      break;
    }
    case "CHOOSE_FOLDER": {
      const uri = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: "Select Project to Visualize",
      });

      if (uri && uri[0]) {
        userChosenFolder = uri[0].fsPath;
        currentActiveRoot = userChosenFolder;
        await refreshAllWebviews();
      }
      break;
    }
    case "RESET_TO_WORKSPACE": {
      userChosenFolder = null;
      currentActiveRoot = null;
      await refreshAllWebviews();
      break;
    }
    case "REQUEST_DATA": {
      await refreshAllWebviews();
      break;
    }
  }
}

/**
 * Scans the active project and pushes the graph to the Webview
 */
async function scanAndSendGraph(webview: vscode.Webview) {
  const rootDir = resolveCurrentProjectFolder();
  currentActiveRoot = rootDir;

  if (!rootDir || !fs.existsSync(rootDir)) {
    const demo = getDemoProject();
    webview.postMessage({
      type: "SET_GRAPH",
      data: demo,
      projectName: "Demo Codebase",
      warning: "No active project folder found. Showing demo architecture map.",
    });
    return;
  }

  const rawFiles: { fullPath: string; relPath: string }[] = [];
  walkProjectFiles(rootDir, rootDir, rawFiles);

  if (rawFiles.length === 0) {
    const demo = getDemoProject();
    webview.postMessage({
      type: "SET_GRAPH",
      data: demo,
      projectName: path.basename(rootDir),
      warning: `No JS/TS/PY files found in '${path.basename(rootDir)}'. Showing demo architecture map.`,
    });
    return;
  }

  const fileMetrics: FileMetric[] = [];
  const fileContents: Record<string, string> = {};

  for (const f of rawFiles) {
    try {
      const content = fs.readFileSync(f.fullPath, "utf-8");
      fileContents[f.relPath] = content;
      const metric = parseSourceCode(f.relPath, content);
      fileMetrics.push(metric);
    } catch (e) {
      console.warn("Could not read file:", f.fullPath, e);
    }
  }

  const projectName = path.basename(rootDir);
  const graph = buildCodebaseGraph(projectName, fileMetrics, fileContents);

  webview.postMessage({
    type: "SET_GRAPH",
    data: graph,
    projectName,
    workspacePath: rootDir,
  });

  // Highlight active editor file if in active project
  if (vscode.window.activeTextEditor) {
    const activePath = vscode.window.activeTextEditor.document.uri.fsPath;
    if (activePath.startsWith(rootDir)) {
      const relPath = path.relative(rootDir, activePath).replace(/\\/g, "/");
      webview.postMessage({
        type: "SELECT_ACTIVE_FILE",
        filePath: relPath,
      });
    }
  }
}

async function refreshAllWebviews() {
  if (currentPanel) {
    await scanAndSendGraph(currentPanel.webview);
  }
  if (currentWebviewView) {
    await scanAndSendGraph(currentWebviewView.webview);
  }
}

function notifyWebviews(message: any) {
  if (currentPanel) {
    currentPanel.webview.postMessage(message);
  }
  if (currentWebviewView) {
    currentWebviewView.webview.postMessage(message);
  }
}

function getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri) {
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "dist", "webview.js")
  );
  const styleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "dist", "webview.css")
  );

  return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NodeEasy Graph</title>
  <link rel="stylesheet" href="${styleUri}">
</head>
<body class="bg-[#08090C] text-[#F1F5F9] m-0 p-0 overflow-hidden w-screen h-screen">
  <div id="root" class="w-full h-full flex flex-col"></div>
  <script src="${scriptUri}"></script>
</body>
</html>`;
}

export function deactivate() {}
