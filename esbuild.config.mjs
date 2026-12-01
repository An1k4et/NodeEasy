import * as esbuild from "esbuild";
import { execSync } from "child_process";
import fs from "fs";

const isWatch = process.argv.includes("--watch");

if (!fs.existsSync("dist")) {
  fs.mkdirSync("dist", { recursive: true });
}

// Build Extension Host (Node.js)
const extensionContext = await esbuild.context({
  entryPoints: ["src/extension.ts"],
  bundle: true,
  format: "cjs",
  platform: "node",
  target: "node18",
  outfile: "dist/extension.js",
  external: ["vscode"],
  sourcemap: true,
  logLevel: "info",
});

// Build Webview UI (Browser)
const webviewContext = await esbuild.context({
  entryPoints: ["src/webview/index.tsx"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020", "chrome90"],
  outfile: "dist/webview.js",
  define: {
    "process.env.NODE_ENV": '"production"',
  },
  loader: {
    ".png": "dataurl",
    ".svg": "text",
  },
  sourcemap: true,
  logLevel: "info",
});

function buildCss() {
  console.log("⚡ Compiling Tailwind + React Flow CSS for Webview...");
  try {
    execSync("npx tailwindcss -i ./src/app/globals.css -o ./dist/webview.css --minify", {
      stdio: "inherit",
    });
    console.log("✓ Compiled dist/webview.css with full Tailwind and React Flow styles!");
  } catch (e) {
    console.error("Tailwind build error:", e);
  }
}

if (isWatch) {
  await extensionContext.watch();
  await webviewContext.watch();
  buildCss();
  console.log("Watching for changes...");
} else {
  await extensionContext.rebuild();
  await webviewContext.rebuild();
  await extensionContext.dispose();
  await webviewContext.dispose();
  buildCss();
  console.log("✓ All extension bundles and styles ready!");
}
