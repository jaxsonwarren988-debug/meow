"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import "@xterm/xterm/css/xterm.css";
import {
  copyOrMoveNode,
  countNodes,
  formatPromptPath,
  getNode,
  loadVfs,
  mkdirNode,
  nodeSize,
  removeNode,
  resetVfs,
  resolvePath,
  saveVfs,
  subscribeVfs,
  writeFileNode,
  type VfsNode,
} from "@/lib/virtual-fs";
import { WALLPAPERS } from "@/lib/wallpapers";
import { evaluateExpression } from "@/lib/safe-math";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

const HISTORY_KEY = "galaxy_webterm_history_v1";

type TermThemeKey = "mint" | "dracula" | "nord" | "matrix" | "light";

const TERM_THEMES: Record<
  TermThemeKey,
  { label: string; bg: string; fg: string; cursor: string; selection: string; black: string; red: string; green: string; yellow: string; blue: string; magenta: string; cyan: string; white: string }
> = {
  mint: {
    label: "Mint Dark",
    bg: "#0c1219",
    fg: "#e6edf5",
    cursor: "#86efac",
    selection: "rgba(134, 239, 172, 0.28)",
    black: "#1b2430",
    red: "#f87171",
    green: "#86efac",
    yellow: "#fde047",
    blue: "#93c5fd",
    magenta: "#d8b4fe",
    cyan: "#67e8f9",
    white: "#f1f5f9",
  },
  dracula: {
    label: "Dracula",
    bg: "#181926",
    fg: "#f8f8f2",
    cursor: "#ff79c6",
    selection: "rgba(189, 147, 249, 0.3)",
    black: "#21222c",
    red: "#ff5555",
    green: "#50fa7b",
    yellow: "#f1fa8c",
    blue: "#bd93f9",
    magenta: "#ff79c6",
    cyan: "#8be9fd",
    white: "#f8f8f2",
  },
  nord: {
    label: "Nord",
    bg: "#1d222c",
    fg: "#e5e9f0",
    cursor: "#88c0d0",
    selection: "rgba(136, 192, 208, 0.28)",
    black: "#2e3440",
    red: "#bf616a",
    green: "#a3be8c",
    yellow: "#ebcb8b",
    blue: "#81a1c1",
    magenta: "#b48ead",
    cyan: "#88c0d0",
    white: "#eceff4",
  },
  matrix: {
    label: "Phosphor",
    bg: "#050d07",
    fg: "#6ee79a",
    cursor: "#34d399",
    selection: "rgba(52, 211, 153, 0.28)",
    black: "#071a0c",
    red: "#f87171",
    green: "#4ade80",
    yellow: "#bef264",
    blue: "#34d399",
    magenta: "#6ee7b7",
    cyan: "#2dd4bf",
    white: "#d1fae5",
  },
  light: {
    label: "Paper Light",
    bg: "#f6f8fc",
    fg: "#0f172a",
    cursor: "#059669",
    selection: "rgba(5, 150, 105, 0.2)",
    black: "#1e293b",
    red: "#dc2626",
    green: "#059669",
    yellow: "#b45309",
    blue: "#2563eb",
    magenta: "#7c3aed",
    cyan: "#0891b2",
    white: "#e2e8f0",
  },
};

const COMMAND_LIST = [
  "ls", "ll", "la", "cd", "pwd", "cat", "echo", "mkdir", "touch", "rm", "cp", "mv",
  "tree", "find", "grep", "head", "tail", "wc", "stat", "chmod", "nano", "edit", "vi",
  "clear", "help", "man", "whoami", "id", "hostname", "uname", "uptime", "date", "cal",
  "history", "env", "export", "unset", "alias", "which", "df", "free", "ps", "neofetch",
  "calc", "ping", "curl", "sudo", "theme", "wallpaper", "open", "resetfs", "exit",
];

function tokenize(line: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;
  let escape = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (escape) {
      current += ch === "n" ? "\n" : ch === "t" ? "\t" : ch;
      escape = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === ">" && line[i + 1] === ">") {
      if (current) { tokens.push(current); current = ""; }
      tokens.push(">>");
      i++;
      continue;
    }
    if (ch === ">" || ch === "|") {
      if (current) { tokens.push(current); current = ""; }
      tokens.push(ch);
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) { tokens.push(current); current = ""; }
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

function splitChained(line: string): Array<{ cmd: string; op: ";" | "&&" | null }> {
  const parts: Array<{ cmd: string; op: ";" | "&&" | null }> = [];
  let cur = "";
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "\\" && quote !== "'") { cur += ch + (line[++i] || ""); continue; }
    if (quote) { if (ch === quote) quote = null; cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === ";") { parts.push({ cmd: cur.trim(), op: ";" }); cur = ""; continue; }
    if (ch === "&" && line[i + 1] === "&") { parts.push({ cmd: cur.trim(), op: "&&" }); cur = ""; i++; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push({ cmd: cur.trim(), op: null });
  return parts.filter((p) => p.cmd.length > 0);
}

function formatDateShort(ts: number): string {
  const d = new Date(ts);
  const mon = d.toLocaleString("en-US", { month: "short" });
  const day = String(d.getDate()).padStart(2, " ");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${mon} ${day} ${hh}:${mm}`;
}

function safeCalc(expr: string): string {
  const result = evaluateExpression(expr);
  if (!result.ok) return `calc: ${result.error} (allowed: 0-9 + - * / ( ) . % ^)`;
  return String(Number(result.value.toFixed(10)));
}

export function WebTerminal() {
  const router = useRouter();
  const { state, update, notify } = useGalaxy();
  const hostRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<import("@xterm/xterm").Terminal | null>(null);
  const fitRef = useRef<import("@xterm/addon-fit").FitAddon | null>(null);
  const vfsRef = useRef<VfsNode>(loadVfs());
  const cwdRef = useRef<string>("/root");
  const envRef = useRef<Record<string, string>>({
    USER: "root",
    HOSTNAME: "webterm",
    HOME: "/root",
    SHELL: "/bin/websh",
    EDITOR: "nano",
    TERM: "xterm-256color",
    LANG: "en_US.UTF-8",
    PATH: "/usr/local/bin:/usr/bin:/bin",
    SANDBOX: "true",
  });
  const aliasesRef = useRef<Record<string, string>>({ ll: "ls -la", la: "ls -a", cls: "clear" });
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const inputRef = useRef<string>("");
  const cursorRef = useRef<number>(0);
  const bootTimeRef = useRef<number>(0);

  const [cwdDisplay, setCwdDisplay] = useState("~");
  const [termTheme, setTermTheme] = useState<TermThemeKey>(() =>
    state.appearance.colorScheme === "light" ? "light" : "mint"
  );
  const [fontSize, setFontSize] = useState(14);
  const [stats, setStats] = useState({ files: 0, dirs: 0, bytes: 0 });
  const [nano, setNano] = useState<{ path: string; content: string; original: string } | null>(null);
  const [nanoStatus, setNanoStatus] = useState("");
  const [showInfo, setShowInfo] = useState(true);
  const nanoRef = useRef(nano);
  useEffect(() => { nanoRef.current = nano; }, [nano]);

  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  const getPromptAnsi = useCallback(() => {
    const p = formatPromptPath(cwdRef.current, envRef.current.HOME || "/root");
    return `\x1b[1;32mroot@webterm\x1b[0m:\x1b[1;36m${p}\x1b[0m# `;
  }, []);

  const promptVisibleLen = useCallback(() => {
    const p = formatPromptPath(cwdRef.current, envRef.current.HOME || "/root");
    return `root@webterm:${p}# `.length;
  }, []);

  const redrawLine = useCallback(() => {
    const term = termRef.current;
    if (!term) return;
    const text = inputRef.current;
    const cur = cursorRef.current;
    term.write(`\r\x1b[K${getPromptAnsi()}${text}`);
    const back = text.length - cur;
    if (back > 0) term.write(`\x1b[${back}D`);
  }, [getPromptAnsi]);

  const writePrompt = useCallback(() => {
    const term = termRef.current;
    if (!term) return;
    setCwdDisplay(formatPromptPath(cwdRef.current, envRef.current.HOME || "/root"));
    inputRef.current = "";
    cursorRef.current = 0;
    term.write(getPromptAnsi());
  }, [getPromptAnsi]);

  const writeln = useCallback((text = "") => {
    const term = termRef.current;
    if (!term) return;
    const normalized = text.replace(/\r?\n/g, "\r\n");
    term.writeln(normalized);
  }, []);

  const expandVars = useCallback((token: string) => {
    return token.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, name: string) => envRef.current[name] ?? "");
  }, []);

  const executeSingle = useCallback(
    (rawTokens: string[], stdinText: string | null): { stdout: string; stderr: string; exitCode: number; skipPrompt?: boolean } => {
      if (!rawTokens.length) return { stdout: "", stderr: "", exitCode: 0 };
      let stripped = rawTokens;
      while (stripped[0] === "sudo" && stripped.length > 1) stripped = stripped.slice(1);
      const first = stripped[0];
      let expandedTokens = stripped;
      if (aliasesRef.current[first]) {
        expandedTokens = [...tokenize(aliasesRef.current[first]), ...stripped.slice(1)];
      }
      const cmd = expandedTokens[0];
      const args = expandedTokens.slice(1).map(expandVars);
      const flags = new Set<string>();
      const positional: string[] = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a.startsWith("--")) flags.add(a);
        else if (a.startsWith("-") && a.length > 1 && cmd !== "calc" && cmd !== "echo") {
          for (const ch of a.slice(1)) flags.add(`-${ch}`);
        } else {
          positional.push(a);
        }
      }

      const home = envRef.current.HOME || "/root";
      const root = vfsRef.current;
      const cwd = cwdRef.current;

      const commitVfs = (next: VfsNode) => {
        vfsRef.current = next;
        saveVfs(next);
        setStats(countNodes(next));
      };

      switch (cmd) {
        case "help": {
          return {
            exitCode: 0,
            stderr: "",
            stdout: [
              "\x1b[1;32mGalaxyOS Virtual Shell (websh 8.0)\x1b[0m — \x1b[33mSANDBOXED, NO REAL HOST ACCESS\x1b[0m",
              "",
              "\x1b[1;36mFiles & Navigation\x1b[0m",
              "  ls [-la] [dir]       List directory contents",
              "  cd [dir]             Change working directory (~, .., / supported)",
              "  pwd                  Print current working directory",
              "  cat <file...>        Read file contents",
              "  echo <text> [>|>> f] Print text or write/append to a file",
              "  nano <file>          Open the built-in modal text editor",
              "  mkdir [-p] <dir>     Create directory",
              "  touch <file>         Create empty file or update timestamp",
              "  rm [-rf] <path>      Remove file or directory",
              "  cp [-r] <src> <dst>  Copy file or directory",
              "  mv <src> <dst>       Move or rename file or directory",
              "  tree [dir]           Print directory tree",
              "  find [dir] [name]    Search for files by name",
              "  grep [-in] <pat> [f] Search text inside files or piped input",
              "  head / tail [file]   Show first/last 10 lines",
              "  wc [file]            Count lines, words, and bytes",
              "  stat <path>          Show virtual file metadata",
              "  chmod <mode> <path>  Update simulated permission string",
              "",
              "\x1b[1;36mSystem & Utilities\x1b[0m",
              "  whoami | id          Show simulated identity (root)",
              "  hostname | uname     Show simulated host & kernel info",
              "  date | cal | uptime  Show current time, calendar, session uptime",
              "  env | export K=V     View or set shell environment variables",
              "  alias | history      View aliases or command history",
              "  df | free | ps       Simulated resource overview",
              "  neofetch             Display GalaxyOS 8.0 system banner",
              "  calc <expr>          Evaluate math (e.g. calc (12+8)*3)",
              "  ping <host>          Simulated latency check",
              "  clear                Clear terminal screen (or Ctrl+L)",
              "",
              "\x1b[1;36mGalaxyOS Integration\x1b[0m",
              "  theme <dark|light>   Switch GalaxyOS Dark/Light mode live",
              "  wallpaper [id|list]  List or apply a 4K wallpaper live",
              "  open <app>           Open desktop route (wallpapers, files, tools, apps, books)",
              "  resetfs              Restore the virtual filesystem to defaults",
            ].join("\n"),
          };
        }
        case "man": {
          const target = positional[0];
          if (!target) return { stdout: "", stderr: "What manual page do you want? Try: man ls", exitCode: 1 };
          return {
            stdout: `\x1b[1m${target.toUpperCase()}(1)\x1b[0m — GalaxyOS Virtual Shell Sandbox\nRun 'help' for quick syntax. Note: '${target}' operates strictly inside your browser's localStorage virtual filesystem.`,
            stderr: "",
            exitCode: 0,
          };
        }
        case "clear": {
          termRef.current?.clear();
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "pwd": {
          return { stdout: cwd, stderr: "", exitCode: 0 };
        }
        case "whoami": {
          return { stdout: envRef.current.USER || "root", stderr: "", exitCode: 0 };
        }
        case "id": {
          return { stdout: "uid=0(root) gid=0(root) groups=0(root),100(sandbox)", stderr: "", exitCode: 0 };
        }
        case "hostname": {
          return { stdout: envRef.current.HOSTNAME || "webterm", stderr: "", exitCode: 0 };
        }
        case "uname": {
          if (flags.has("-a")) {
            return { stdout: "Linux webterm 6.8.0-galaxy-sandbox #8 SMP WebAssembly x86_64 GNU/Linux (Simulated)", stderr: "", exitCode: 0 };
          }
          return { stdout: "Linux (Simulated)", stderr: "", exitCode: 0 };
        }
        case "uptime": {
          const secs = Math.max(1, Math.floor((Date.now() - bootTimeRef.current) / 1000));
          const mins = Math.floor(secs / 60);
          const hrs = Math.floor(mins / 60);
          return { stdout: ` ${new Date().toLocaleTimeString()} up ${hrs}h ${mins % 60}m ${secs % 60}s, 1 user, sandbox load average: 0.04, 0.02, 0.00`, stderr: "", exitCode: 0 };
        }
        case "date": {
          return { stdout: new Date().toString(), stderr: "", exitCode: 0 };
        }
        case "cal": {
          const now = new Date();
          const year = now.getFullYear();
          const month = now.getMonth();
          const header = now.toLocaleString("en-US", { month: "long", year: "numeric" });
          const firstDay = new Date(year, month, 1).getDay();
          const days = new Date(year, month + 1, 0).getDate();
          const today = now.getDate();
          const lines = [`   \x1b[1;36m${header}\x1b[0m`, "Su Mo Tu We Th Fr Sa"];
          let row = "   ".repeat(firstDay);
          for (let d = 1; d <= days; d++) {
            const label = String(d).padStart(2, " ");
            row += d === today ? `\x1b[7m${label}\x1b[0m ` : `${label} `;
            if ((firstDay + d) % 7 === 0) { lines.push(row.trimEnd()); row = ""; }
          }
          if (row.trim()) lines.push(row.trimEnd());
          return { stdout: lines.join("\n"), stderr: "", exitCode: 0 };
        }
        case "echo": {
          return { stdout: args.join(" "), stderr: "", exitCode: 0 };
        }
        case "ls": {
          const showAll = flags.has("-a") || flags.has("--all");
          const longFmt = flags.has("-l");
          const targetPath = resolvePath(cwd, positional[0] || ".", home);
          const node = getNode(root, targetPath);
          if (!node) return { stdout: "", stderr: `ls: cannot access '${positional[0]}': No such file or directory`, exitCode: 1 };
          if (node.type === "file") {
            return {
              stdout: longFmt
                ? `${node.mode} 1 ${node.owner} ${node.group} ${String(nodeSize(node)).padStart(6, " ")} ${formatDateShort(node.mtime)} ${node.name}`
                : node.name,
              stderr: "",
              exitCode: 0,
            };
          }
          let entries = Object.values(node.children || {}).sort((a, b) => {
            if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
            return a.name.localeCompare(b.name);
          });
          if (!showAll) entries = entries.filter((e) => !e.name.startsWith("."));
          if (longFmt) {
            const rows: string[] = [`total ${entries.length}`];
            if (showAll) {
              rows.push(`drwxr-xr-x 2 root root   4096 ${formatDateShort(node.mtime)} \x1b[1;34m.\x1b[0m`);
              rows.push(`drwxr-xr-x 2 root root   4096 ${formatDateShort(node.mtime)} \x1b[1;34m..\x1b[0m`);
            }
            for (const e of entries) {
              const nameColored =
                e.type === "dir"
                  ? `\x1b[1;34m${e.name}/\x1b[0m`
                  : e.mode.includes("x")
                    ? `\x1b[1;32m${e.name}\x1b[0m`
                    : e.name;
              rows.push(`${e.mode} 1 ${e.owner} ${e.group} ${String(nodeSize(e)).padStart(6, " ")} ${formatDateShort(e.mtime)} ${nameColored}`);
            }
            return { stdout: rows.join("\n"), stderr: "", exitCode: 0 };
          }
          const formatted = entries.map((e) =>
            e.type === "dir"
              ? `\x1b[1;34m${e.name}/\x1b[0m`
              : e.mode.includes("x")
                ? `\x1b[1;32m${e.name}\x1b[0m`
                : e.name
          );
          return { stdout: formatted.join("  "), stderr: "", exitCode: 0 };
        }
        case "cd": {
          const target = positional[0] || "~";
          const nextPath = resolvePath(cwd, target, home);
          const node = getNode(root, nextPath);
          if (!node) return { stdout: "", stderr: `cd: ${target}: No such file or directory`, exitCode: 1 };
          if (node.type !== "dir") return { stdout: "", stderr: `cd: ${target}: Not a directory`, exitCode: 1 };
          cwdRef.current = nextPath;
          setCwdDisplay(formatPromptPath(nextPath, home));
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "cat": {
          if (!positional.length) {
            return stdinText !== null
              ? { stdout: stdinText, stderr: "", exitCode: 0 }
              : { stdout: "", stderr: "cat: missing file operand", exitCode: 1 };
          }
          const out: string[] = [];
          for (const p of positional) {
            const abs = resolvePath(cwd, p, home);
            const node = getNode(root, abs);
            if (!node) return { stdout: "", stderr: `cat: ${p}: No such file or directory`, exitCode: 1 };
            if (node.type === "dir") return { stdout: "", stderr: `cat: ${p}: Is a directory`, exitCode: 1 };
            out.push((node.content || "").replace(/\n$/, ""));
          }
          return { stdout: out.join("\n"), stderr: "", exitCode: 0 };
        }
        case "mkdir": {
          if (!positional.length) return { stdout: "", stderr: "mkdir: missing operand", exitCode: 1 };
          let cur = root;
          for (const p of positional) {
            const abs = resolvePath(cwd, p, home);
            const res = mkdirNode(cur, abs, flags.has("-p"));
            if (!res.ok) return { stdout: "", stderr: `mkdir: ${res.error}`, exitCode: 1 };
            cur = res.root;
          }
          commitVfs(cur);
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "touch": {
          if (!positional.length) return { stdout: "", stderr: "touch: missing file operand", exitCode: 1 };
          let cur = root;
          for (const p of positional) {
            const abs = resolvePath(cwd, p, home);
            const existing = getNode(cur, abs);
            if (existing && existing.type === "dir") continue;
            const res = writeFileNode(cur, abs, existing?.content || "", false);
            if (!res.ok) return { stdout: "", stderr: `touch: ${res.error}`, exitCode: 1 };
            cur = res.root;
          }
          commitVfs(cur);
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "rm": {
          if (!positional.length) return { stdout: "", stderr: "rm: missing operand", exitCode: 1 };
          let cur = root;
          const recursive = flags.has("-r") || flags.has("-R");
          const force = flags.has("-f");
          for (const p of positional) {
            const abs = resolvePath(cwd, p, home);
            const res = removeNode(cur, abs, recursive, force);
            if (!res.ok) return { stdout: "", stderr: `rm: ${res.error}`, exitCode: 1 };
            cur = res.root;
          }
          commitVfs(cur);
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "cp":
        case "mv": {
          if (positional.length < 2) return { stdout: "", stderr: `${cmd}: missing destination operand`, exitCode: 1 };
          const src = resolvePath(cwd, positional[0], home);
          const dst = resolvePath(cwd, positional[1], home);
          const res = copyOrMoveNode(root, src, dst, cmd === "mv", flags.has("-r") || flags.has("-R"));
          if (!res.ok) return { stdout: "", stderr: `${cmd}: ${res.error}`, exitCode: 1 };
          commitVfs(res.root);
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "chmod": {
          if (positional.length < 2) return { stdout: "", stderr: "chmod: usage: chmod <mode> <file> (e.g. chmod +x script.sh)", exitCode: 1 };
          const [modeArg, fileArg] = positional;
          const abs = resolvePath(cwd, fileArg, home);
          const next = JSON.parse(JSON.stringify(root)) as VfsNode;
          const node = getNode(next, abs);
          if (!node) return { stdout: "", stderr: `chmod: cannot access '${fileArg}': No such file or directory`, exitCode: 1 };
          const prefix = node.type === "dir" ? "d" : "-";
          if (modeArg === "+x" || modeArg === "755") node.mode = `${prefix}rwxr-xr-x`;
          else if (modeArg === "-x" || modeArg === "644") node.mode = `${prefix}rw-r--r--`;
          else if (modeArg === "600") node.mode = `${prefix}rw-------`;
          else if (modeArg === "777") node.mode = `${prefix}rwxrwxrwx`;
          else node.mode = modeArg.length === 10 ? modeArg : `${prefix}rw-r--r--`;
          commitVfs(next);
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "stat": {
          if (!positional[0]) return { stdout: "", stderr: "stat: missing operand", exitCode: 1 };
          const abs = resolvePath(cwd, positional[0], home);
          const node = getNode(root, abs);
          if (!node) return { stdout: "", stderr: `stat: cannot stat '${positional[0]}': No such file or directory`, exitCode: 1 };
          return {
            stdout: [
              `  File: ${abs}`,
              `  Type: ${node.type === "dir" ? "directory" : "regular file"} (virtual sandbox)`,
              `  Size: ${nodeSize(node)} bytes`,
              `Access: ${node.mode}  Uid: (0/${node.owner})  Gid: (0/${node.group})`,
              `Modify: ${new Date(node.mtime).toISOString()}`,
            ].join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "tree": {
          const startPath = resolvePath(cwd, positional[0] || ".", home);
          const start = getNode(root, startPath);
          if (!start) return { stdout: "", stderr: `tree: '${positional[0]}': No such file or directory`, exitCode: 1 };
          const lines: string[] = [`\x1b[1;34m${positional[0] || formatPromptPath(startPath, home)}\x1b[0m`];
          let dCount = 0;
          let fCount = 0;
          const walk = (n: VfsNode, prefix: string, depth: number) => {
            if (depth > 5 || n.type !== "dir") return;
            const list = Object.values(n.children || {})
              .filter((e) => flags.has("-a") || !e.name.startsWith("."))
              .sort((a, b) => a.name.localeCompare(b.name));
            list.forEach((entry, idx) => {
              const last = idx === list.length - 1;
              const branch = last ? "└── " : "├── ";
              if (entry.type === "dir") {
                dCount++;
                lines.push(`${prefix}${branch}\x1b[1;34m${entry.name}/\x1b[0m`);
                walk(entry, prefix + (last ? "    " : "│   "), depth + 1);
              } else {
                fCount++;
                lines.push(`${prefix}${branch}${entry.name}`);
              }
            });
          };
          walk(start, "", 0);
          lines.push("", `${dCount} directories, ${fCount} files`);
          return { stdout: lines.join("\n"), stderr: "", exitCode: 0 };
        }
        case "find": {
          const base = resolvePath(cwd, positional[0] && getNode(root, resolvePath(cwd, positional[0], home)) ? positional[0] : ".", home);
          const needle = (positional[1] || (positional[0] && !getNode(root, resolvePath(cwd, positional[0], home)) ? positional[0] : "")).toLowerCase().replace(/\*/g, "");
          const start = getNode(root, base);
          if (!start) return { stdout: "", stderr: `find: '${base}': No such file or directory`, exitCode: 1 };
          const hits: string[] = [];
          const walk = (n: VfsNode, p: string) => {
            if (!needle || n.name.toLowerCase().includes(needle)) hits.push(p);
            if (n.type === "dir") {
              for (const child of Object.values(n.children || {})) {
                walk(child, p === "/" ? `/${child.name}` : `${p}/${child.name}`);
              }
            }
          };
          walk(start, base);
          return { stdout: hits.join("\n"), stderr: "", exitCode: 0 };
        }
        case "grep": {
          const pattern = positional[0];
          if (!pattern) return { stdout: "", stderr: "grep: usage: grep [-in] <pattern> [file]", exitCode: 1 };
          const ci = flags.has("-i");
          const showNum = flags.has("-n");
          const matchLine = (line: string) =>
            ci ? line.toLowerCase().includes(pattern.toLowerCase()) : line.includes(pattern);
          const highlight = (line: string) => {
            const re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), ci ? "gi" : "g");
            return line.replace(re, (m) => `\x1b[1;31m${m}\x1b[0m`);
          };
          let source = stdinText;
          if (positional[1]) {
            const abs = resolvePath(cwd, positional[1], home);
            const node = getNode(root, abs);
            if (!node || node.type === "dir") return { stdout: "", stderr: `grep: ${positional[1]}: No such file`, exitCode: 1 };
            source = node.content || "";
          }
          if (source === null) return { stdout: "", stderr: "grep: missing file or piped input", exitCode: 1 };
          const matched = source
            .split("\n")
            .map((line, i) => ({ line, num: i + 1 }))
            .filter((x) => matchLine(x.line))
            .map((x) => (showNum ? `\x1b[32m${x.num}\x1b[0m:${highlight(x.line)}` : highlight(x.line)));
          return { stdout: matched.join("\n"), stderr: "", exitCode: matched.length ? 0 : 1 };
        }
        case "head":
        case "tail": {
          const fileArg = positional[0];
          let text = stdinText;
          if (fileArg) {
            const node = getNode(root, resolvePath(cwd, fileArg, home));
            if (!node || node.type === "dir") return { stdout: "", stderr: `${cmd}: ${fileArg}: No such file`, exitCode: 1 };
            text = node.content || "";
          }
          if (text === null) return { stdout: "", stderr: `${cmd}: missing file operand`, exitCode: 1 };
          const lines = text.split("\n");
          const sliced = cmd === "head" ? lines.slice(0, 10) : lines.slice(-10);
          return { stdout: sliced.join("\n"), stderr: "", exitCode: 0 };
        }
        case "wc": {
          let text = stdinText;
          let label = "";
          if (positional[0]) {
            const node = getNode(root, resolvePath(cwd, positional[0], home));
            if (!node || node.type === "dir") return { stdout: "", stderr: `wc: ${positional[0]}: No such file`, exitCode: 1 };
            text = node.content || "";
            label = ` ${positional[0]}`;
          }
          if (text === null) return { stdout: "", stderr: "wc: missing operand", exitCode: 1 };
          const lineCount = text ? text.split("\n").length : 0;
          const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
          const byteCount = new Blob([text]).size;
          return { stdout: `${String(lineCount).padStart(5)} ${String(wordCount).padStart(6)} ${String(byteCount).padStart(6)}${label}`, stderr: "", exitCode: 0 };
        }
        case "nano":
        case "edit":
        case "vi": {
          const target = positional[0] || "untitled.txt";
          const abs = resolvePath(cwd, target, home);
          const existing = getNode(root, abs);
          if (existing && existing.type === "dir") return { stdout: "", stderr: `${cmd}: ${target}: Is a directory`, exitCode: 1 };
          const content = existing?.content || "";
          setNano({ path: abs, content, original: content });
          setNanoStatus(existing ? `Read ${content.split("\n").length} lines` : "New File");
          return { stdout: `\x1b[2mOpening ${abs} in nano editor...\x1b[0m`, stderr: "", exitCode: 0 };
        }
        case "history": {
          return {
            stdout: historyRef.current.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "env": {
          return {
            stdout: Object.entries(envRef.current).map(([k, v]) => `${k}=${v}`).join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "export": {
          if (!positional[0] || !positional[0].includes("=")) return { stdout: "", stderr: "export: usage: export KEY=VALUE", exitCode: 1 };
          const eq = positional[0].indexOf("=");
          const k = positional[0].slice(0, eq).trim();
          const v = positional[0].slice(eq + 1);
          if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) return { stdout: "", stderr: `export: '${k}': not a valid identifier`, exitCode: 1 };
          envRef.current[k] = v;
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "unset": {
          for (const k of positional) delete envRef.current[k];
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "alias": {
          if (!positional[0]) {
            return { stdout: Object.entries(aliasesRef.current).map(([k, v]) => `alias ${k}='${v}'`).join("\n"), stderr: "", exitCode: 0 };
          }
          const eq = positional[0].indexOf("=");
          if (eq === -1) return { stdout: aliasesRef.current[positional[0]] ? `alias ${positional[0]}='${aliasesRef.current[positional[0]]}'` : `alias: ${positional[0]}: not found`, stderr: "", exitCode: 0 };
          aliasesRef.current[positional[0].slice(0, eq)] = positional[0].slice(eq + 1);
          return { stdout: "", stderr: "", exitCode: 0 };
        }
        case "which": {
          const target = positional[0];
          if (!target) return { stdout: "", stderr: "", exitCode: 1 };
          return COMMAND_LIST.includes(target)
            ? { stdout: `/usr/bin/${target} (websh builtin)`, stderr: "", exitCode: 0 }
            : { stdout: "", stderr: `${target} not found`, exitCode: 1 };
        }
        case "df": {
          const s = countNodes(root);
          const usedKb = Math.max(1, Math.ceil(s.bytes / 1024));
          return {
            stdout: [
              "Filesystem       Size  Used Avail Use% Mounted on",
              `localStorage     5.0M  ${String(usedKb).padStart(3)}K  4.9M   1% / (sandboxed)`,
              "indexedDB        120M   --   120M   -- /media/wallpapers",
            ].join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "free": {
          const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
          return {
            stdout: [
              "               total        used        free      shared",
              `Mem (est):     ${mem * 1024}Mi      512Mi     ${mem * 1024 - 512}Mi         0Mi`,
              "Sandbox:       Isolated browser tab heap (no real OS access)",
            ].join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "ps": {
          return {
            stdout: [
              "  PID TTY          TIME CMD",
              "    1 pts/0    00:00:00 galaxy-desktop",
              "   14 pts/0    00:00:00 wallpaper-engine",
              "   27 pts/0    00:00:00 websh (sandboxed)",
              "   42 pts/0    00:00:00 ps",
            ].join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "neofetch": {
          const s = countNodes(root);
          const curState = stateRef.current;
          return {
            exitCode: 0,
            stderr: "",
            stdout: [
              `\x1b[1;32m      .-/+oossssoo+/-.      \x1b[0m  \x1b[1;32mroot\x1b[0m@\x1b[1;36mwebterm\x1b[0m`,
              `\x1b[1;32m    \`:+ssssssssssssssss+:\`  \x1b[0m  ------------------`,
              `\x1b[1;32m   -+ssssssssssssssssssyy+- \x1b[0m  \x1b[1;36mOS:\x1b[0m GalaxyOS 8.0 Cinnamon Glass`,
              `\x1b[1;32m .ossssssssss\x1b[1;37mdMMMNy\x1b[1;32msssso.   \x1b[0m  \x1b[1;36mKernel:\x1b[0m websh-sandbox 6.8.0 (Browser)`,
              `\x1b[1;32m /ssssssssss\x1b[1;37mhdmNNmmy\x1b[1;32msssss/  \x1b[0m  \x1b[1;36mShell:\x1b[0m xterm.js + Virtual FS`,
              `\x1b[1;32m +sssssssss\x1b[1;37mhmydMMMMdy\x1b[1;32mssss+  \x1b[0m  \x1b[1;36mMode:\x1b[0m ${curState.appearance.colorScheme} (${curState.theme})`,
              `\x1b[1;32m +sssssssss\x1b[1;37mMMm\x1b[1;32mss\x1b[1;37mMMMM\x1b[1;32mssssss+  \x1b[0m  \x1b[1;36mWallpaper:\x1b[0m ${curState.wallpaper.id}`,
              `\x1b[1;32m /sssssssss\x1b[1;37mMMN\x1b[1;32mss\x1b[1;37mMMMM\x1b[1;32mssssss/  \x1b[0m  \x1b[1;36mVFS:\x1b[0m ${s.files} files, ${s.dirs} dirs (${(s.bytes / 1024).toFixed(1)} KB)`,
              `\x1b[1;32m .ossssssss\x1b[1;37mdMMMNdy\x1b[1;32msssssso.  \x1b[0m  \x1b[1;36mViewport:\x1b[0m ${window.innerWidth}x${window.innerHeight}`,
              `\x1b[1;32m   -+ssssssssssssssssss+-   \x1b[0m  \x1b[1;36mSecurity:\x1b[0m \x1b[33mIsolated Sandbox (No Host Access)\x1b[0m`,
              `\x1b[1;32m    \`:+ssssssssssssss+:\`    \x1b[0m  \x1b[40m   \x1b[41m   \x1b[42m   \x1b[43m   \x1b[44m   \x1b[45m   \x1b[46m   \x1b[47m   \x1b[0m`,
            ].join("\n"),
          };
        }
        case "calc": {
          return { stdout: safeCalc(args.join(" ")), stderr: "", exitCode: 0 };
        }
        case "ping": {
          const host = positional[0] || "galaxy.local";
          return {
            stdout: [
              `PING ${host} (127.0.0.1) 56(84) bytes of data. [SIMULATED IN SANDBOX]`,
              `64 bytes from ${host}: icmp_seq=1 ttl=64 time=0.42 ms`,
              `64 bytes from ${host}: icmp_seq=2 ttl=64 time=0.38 ms`,
              `64 bytes from ${host}: icmp_seq=3 ttl=64 time=0.41 ms`,
              `--- ${host} ping statistics ---`,
              `3 packets transmitted, 3 received, 0% packet loss`,
            ].join("\n"),
            stderr: "",
            exitCode: 0,
          };
        }
        case "curl": {
          return {
            stdout: "",
            stderr: "curl: arbitrary raw sockets are disabled inside this browser sandbox. Use Slate Browser (/slate) for web browsing.",
            exitCode: 1,
          };
        }
        case "sudo": {
          return { stdout: "You are already root inside the virtual sandbox. Run the command directly.", stderr: "", exitCode: 0 };
        }
        case "theme": {
          const mode = positional[0]?.toLowerCase();
          if (mode === "dark" || mode === "light") {
            update((s) => ({ ...s, appearance: { ...s.appearance, colorScheme: mode } }));
            setTermTheme(mode === "light" ? "light" : "mint");
            notify(`Switched GalaxyOS to ${mode} mode`);
            return { stdout: `\x1b[32m✓\x1b[0m Switched GalaxyOS appearance to \x1b[1m${mode}\x1b[0m mode.`, stderr: "", exitCode: 0 };
          }
          return { stdout: `Current mode: ${stateRef.current.appearance.colorScheme}. Usage: theme <dark|light>`, stderr: "", exitCode: 0 };
        }
        case "wallpaper": {
          const arg = positional[0];
          if (!arg || arg === "list") {
            return {
              stdout: [
                "\x1b[1;36mAvailable 4K Wallpapers:\x1b[0m",
                ...WALLPAPERS.map((w) => `  ${w.id.padEnd(20)} ${w.collection.padEnd(10)} ${w.live ? "\x1b[32mlive\x1b[0m" : "still"}  — ${w.name}`),
                "",
                "Apply one with: wallpaper <id>  (e.g. wallpaper neon-rain)",
              ].join("\n"),
              stderr: "",
              exitCode: 0,
            };
          }
          const found = WALLPAPERS.find((w) => w.id === arg);
          if (!found) return { stdout: "", stderr: `wallpaper: '${arg}' not found. Run 'wallpaper list'.`, exitCode: 1 };
          update((s) => ({ ...s, background: found.poster, wallpaper: { ...s.wallpaper, id: found.id, customVideo: "", motion: true } }));
          notify(`${found.name} applied`);
          return { stdout: `\x1b[32m✓\x1b[0m Applied wallpaper: \x1b[1m${found.name}\x1b[0m (${found.collection})`, stderr: "", exitCode: 0 };
        }
        case "open": {
          const routeMap: Record<string, string> = {
            desktop: "/os", os: "/os", play: "/play", ps5: "/play", ai: "/ai", ciri: "/ai", chat: "/chat", shop: "/shop", lux: "/shop", weather: "/weather", plugins: "/plugins", tweaks: "/plugins", wallpapers: "/wallpapers", desktophut: "/wallpapers", files: "/files", tools: "/tools",
            apps: "/apps", books: "/books", library: "/books", browser: "/slate", slate: "/slate",
            ripple: "/ripple", pyrite: "/pyrite/", settings: "/settings", changes: "/changes", links: "/links",
          };
          const key = (positional[0] || "").toLowerCase();
          if (!key || !routeMap[key]) {
            return { stdout: `Usage: open <${Object.keys(routeMap).join("|")}>`, stderr: "", exitCode: 0 };
          }
          if (routeMap[key].startsWith("/pyrite")) {
            window.location.assign("/pyrite/");
          } else {
            router.push(routeMap[key]);
          }
          return { stdout: `Opening ${routeMap[key]}...`, stderr: "", exitCode: 0 };
        }
        case "resetfs": {
          const fresh = resetVfs();
          vfsRef.current = fresh;
          cwdRef.current = "/root";
          setCwdDisplay("~");
          setStats(countNodes(fresh));
          notify("Virtual filesystem reset");
          return { stdout: "\x1b[33mVirtual filesystem restored to default state.\x1b[0m", stderr: "", exitCode: 0 };
        }
        case "exit": {
          return { stdout: "\x1b[2mSession remains active (close this window or navigate to exit).\x1b[0m", stderr: "", exitCode: 0 };
        }
        default:
          return { stdout: "", stderr: `websh: ${cmd}: command not found. Type 'help' for available commands.`, exitCode: 127 };
      }
    },
    [expandVars, notify, router, update]
  );

  const runCommandLine = useCallback(
    (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) {
        writePrompt();
        return;
      }
      historyRef.current = [...historyRef.current.filter((x) => x !== trimmed), trimmed].slice(-120);
      historyIdxRef.current = -1;
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(historyRef.current)); } catch {}

      const chains = splitChained(trimmed);
      let lastCode = 0;
      for (const segment of chains) {
        if (segment.op === null && lastCode !== 0 && chains.length > 1) {
          // handled below after execution
        }
        const tokens = tokenize(segment.cmd);
        if (!tokens.length) continue;

        // Check output redirection (> or >>) at end
        let redirectMode: ">" | ">>" | null = null;
        let redirectTarget = "";
        const redirIdx = tokens.findIndex((t) => t === ">" || t === ">>");
        let pipeTokens = tokens;
        if (redirIdx !== -1) {
          redirectMode = tokens[redirIdx] as ">" | ">>";
          redirectTarget = tokens[redirIdx + 1] || "";
          pipeTokens = tokens.slice(0, redirIdx);
          if (!redirectTarget) {
            writeln("\x1b[31mwebsh: syntax error near unexpected token 'newline'\x1b[0m");
            lastCode = 2;
            break;
          }
        }

        // Split by pipe |
        const stages: string[][] = [[]];
        for (const t of pipeTokens) {
          if (t === "|") stages.push([]);
          else stages[stages.length - 1].push(t);
        }

        let currentOut: string | null = null;
        let hadErr = false;
        for (const stage of stages) {
          const result = executeSingle(stage, currentOut);
          lastCode = result.exitCode;
          if (result.stderr) {
            writeln(`\x1b[31m${result.stderr}\x1b[0m`);
            hadErr = true;
          }
          currentOut = result.stdout;
        }

        if (redirectMode && redirectTarget && !hadErr) {
          const cleanOut = (currentOut ?? "").replace(/\x1b\[[0-9;]*m/g, "") + "\n";
          const abs = resolvePath(cwdRef.current, expandVars(redirectTarget), envRef.current.HOME || "/root");
          const saved = writeFileNode(vfsRef.current, abs, cleanOut, redirectMode === ">>");
          if (!saved.ok) {
            writeln(`\x1b[31mwebsh: ${redirectTarget}: ${saved.error}\x1b[0m`);
            lastCode = 1;
          } else {
            vfsRef.current = saved.root;
            saveVfs(saved.root);
            setStats(countNodes(saved.root));
          }
        } else if (currentOut) {
          writeln(currentOut);
        }

        if (segment.op === "&&" && lastCode !== 0) break;
      }

      writePrompt();
    },
    [executeSingle, expandVars, writePrompt, writeln]
  );

  const handleAutocomplete = useCallback(() => {
    const text = inputRef.current.slice(0, cursorRef.current);
    const parts = text.split(/\s+/);
    const last = parts[parts.length - 1] || "";
    if (parts.length <= 1) {
      const matches = COMMAND_LIST.filter((c) => c.startsWith(last));
      if (matches.length === 1) {
        const rest = matches[0].slice(last.length) + " ";
        inputRef.current = text + rest + inputRef.current.slice(cursorRef.current);
        cursorRef.current += rest.length;
        redrawLine();
      } else if (matches.length > 1) {
        writeln("");
        writeln(matches.join("  "));
        redrawLine();
      }
      return;
    }
    const home = envRef.current.HOME || "/root";
    const slashIdx = last.lastIndexOf("/");
    const dirPart = slashIdx >= 0 ? last.slice(0, slashIdx + 1) : "";
    const prefix = slashIdx >= 0 ? last.slice(slashIdx + 1) : last;
    const absDir = resolvePath(cwdRef.current, dirPart || ".", home);
    const dirNode = getNode(vfsRef.current, absDir);
    if (!dirNode || dirNode.type !== "dir") return;
    const matches = Object.values(dirNode.children || {})
      .filter((n) => n.name.startsWith(prefix))
      .map((n) => n.name + (n.type === "dir" ? "/" : ""));
    if (matches.length === 1) {
      const rest = matches[0].slice(prefix.length) + (matches[0].endsWith("/") ? "" : " ");
      inputRef.current = text + rest + inputRef.current.slice(cursorRef.current);
      cursorRef.current += rest.length;
      redrawLine();
    } else if (matches.length > 1) {
      writeln("");
      writeln(matches.join("  "));
      redrawLine();
    }
  }, [redrawLine, writeln]);

  const sendQuickCommand = useCallback(
    (cmd: string) => {
      const term = termRef.current;
      if (!term || nanoRef.current) return;
      inputRef.current = cmd;
      cursorRef.current = cmd.length;
      redrawLine();
      term.writeln("");
      runCommandLine(cmd);
      term.focus();
    },
    [redrawLine, runCommandLine]
  );

  // Hydrate & sync VFS changes made in /files or another terminal window
  useEffect(() => {
    const t = setTimeout(() => {
      const current = loadVfs();
      vfsRef.current = current;
      setStats(countNodes(current));
    }, 0);
    const unsub = subscribeVfs((next) => {
      vfsRef.current = next;
      setStats(countNodes(next));
    });
    return () => { clearTimeout(t); unsub(); };
  }, []);

  // Initialize xterm.js on mount
  useEffect(() => {
    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;
    bootTimeRef.current = Date.now();
    try {
      const savedHist = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      if (Array.isArray(savedHist)) historyRef.current = savedHist.filter((x): x is string => typeof x === "string");
    } catch {}

    const boot = async () => {
      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);
      if (disposed || !hostRef.current) return;
      const palette = TERM_THEMES[termTheme];
      const term = new Terminal({
        cursorBlink: true,
        cursorStyle: "block",
        fontSize,
        lineHeight: 1.28,
        fontFamily: 'ui-monospace, "JetBrains Mono", "Fira Code", Menlo, Monaco, Consolas, monospace',
        scrollback: 1500,
        convertEol: false,
        theme: {
          background: palette.bg,
          foreground: palette.fg,
          cursor: palette.cursor,
          selectionBackground: palette.selection,
          black: palette.black,
          red: palette.red,
          green: palette.green,
          yellow: palette.yellow,
          blue: palette.blue,
          magenta: palette.magenta,
          cyan: palette.cyan,
          white: palette.white,
        },
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(hostRef.current);
      fit.fit();
      termRef.current = term;
      fitRef.current = fit;

      term.writeln("\x1b[1;32mGalaxyOS 8.0 Cinnamon Glass\x1b[0m — Browser Terminal (\x1b[36mxterm.js\x1b[0m)");
      term.writeln("\x1b[33m[SANDBOX]\x1b[0m Simulated Linux environment backed by localStorage. No real host access.");
      term.writeln("\x1b[2mType 'help' for commands, 'neofetch' for system info, or 'nano notes.txt' to edit.\x1b[0m");
      term.writeln("");
      writePrompt();
      term.focus();

      term.onData((data) => {
        if (nanoRef.current) return;
        for (let i = 0; i < data.length; i++) {
          const seq = data.slice(i);
          if (seq.startsWith("\x1b[A")) {
            // Up
            if (historyRef.current.length) {
              if (historyIdxRef.current === -1) historyIdxRef.current = historyRef.current.length - 1;
              else historyIdxRef.current = Math.max(0, historyIdxRef.current - 1);
              inputRef.current = historyRef.current[historyIdxRef.current] || "";
              cursorRef.current = inputRef.current.length;
              redrawLine();
            }
            i += 2;
            continue;
          }
          if (seq.startsWith("\x1b[B")) {
            // Down
            if (historyIdxRef.current !== -1) {
              historyIdxRef.current++;
              if (historyIdxRef.current >= historyRef.current.length) {
                historyIdxRef.current = -1;
                inputRef.current = "";
              } else {
                inputRef.current = historyRef.current[historyIdxRef.current] || "";
              }
              cursorRef.current = inputRef.current.length;
              redrawLine();
            }
            i += 2;
            continue;
          }
          if (seq.startsWith("\x1b[D")) {
            if (cursorRef.current > 0) { cursorRef.current--; term.write("\x1b[D"); }
            i += 2;
            continue;
          }
          if (seq.startsWith("\x1b[C")) {
            if (cursorRef.current < inputRef.current.length) { cursorRef.current++; term.write("\x1b[C"); }
            i += 2;
            continue;
          }
          if (seq.startsWith("\x1b[H") || seq.startsWith("\x1bOH")) {
            cursorRef.current = 0; redrawLine(); i += 2; continue;
          }
          if (seq.startsWith("\x1b[F") || seq.startsWith("\x1bOF")) {
            cursorRef.current = inputRef.current.length; redrawLine(); i += 2; continue;
          }
          if (seq.startsWith("\x1b[3~")) {
            // Delete
            if (cursorRef.current < inputRef.current.length) {
              inputRef.current = inputRef.current.slice(0, cursorRef.current) + inputRef.current.slice(cursorRef.current + 1);
              redrawLine();
            }
            i += 3;
            continue;
          }
          if (data[i] === "\x1b") break; // ignore other escape sequences

          const ch = data[i];
          const code = ch.charCodeAt(0);
          if (ch === "\r" || ch === "\n") {
            const cmd = inputRef.current;
            term.writeln("");
            runCommandLine(cmd);
          } else if (code === 127 || code === 8) {
            if (cursorRef.current > 0) {
              inputRef.current = inputRef.current.slice(0, cursorRef.current - 1) + inputRef.current.slice(cursorRef.current);
              cursorRef.current--;
              redrawLine();
            }
          } else if (code === 9) {
            handleAutocomplete();
          } else if (code === 3) {
            term.writeln("^C");
            writePrompt();
          } else if (code === 12) {
            term.clear();
            redrawLine();
          } else if (code === 1) {
            cursorRef.current = 0;
            redrawLine();
          } else if (code === 5) {
            cursorRef.current = inputRef.current.length;
            redrawLine();
          } else if (code === 21) {
            inputRef.current = inputRef.current.slice(cursorRef.current);
            cursorRef.current = 0;
            redrawLine();
          } else if (code >= 32) {
            const before = inputRef.current.slice(0, cursorRef.current);
            const after = inputRef.current.slice(cursorRef.current);
            inputRef.current = before + ch + after;
            cursorRef.current++;
            if (after.length === 0 && promptVisibleLen() + inputRef.current.length < term.cols) {
              term.write(ch);
            } else {
              redrawLine();
            }
          }
        }
      });

      resizeObserver = new ResizeObserver(() => {
        try { fit.fit(); } catch {}
      });
      resizeObserver.observe(hostRef.current);
    };

    void boot();
    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      termRef.current?.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme and font size live without destroying session
  useEffect(() => {
    const term = termRef.current;
    if (!term) return;
    const p = TERM_THEMES[termTheme];
    term.options.fontSize = fontSize;
    term.options.theme = {
      background: p.bg, foreground: p.fg, cursor: p.cursor, selectionBackground: p.selection,
      black: p.black, red: p.red, green: p.green, yellow: p.yellow,
      blue: p.blue, magenta: p.magenta, cyan: p.cyan, white: p.white,
    };
    try { fitRef.current?.fit(); } catch {}
  }, [termTheme, fontSize]);

  const saveNano = useCallback(() => {
    if (!nano) return;
    const res = writeFileNode(vfsRef.current, nano.path, nano.content, false);
    if (!res.ok) {
      setNanoStatus(`Error: ${res.error}`);
      return;
    }
    vfsRef.current = res.root;
    saveVfs(res.root);
    setStats(countNodes(res.root));
    setNano((cur) => (cur ? { ...cur, original: cur.content } : null));
    const lines = nano.content.split("\n").length;
    setNanoStatus(`Wrote ${lines} lines to ${nano.path}`);
    notify(`Saved ${nano.path}`);
  }, [nano, notify]);

  const closeNano = useCallback(() => {
    setNano(null);
    setNanoStatus("");
    setTimeout(() => termRef.current?.focus(), 40);
  }, []);

  const palette = TERM_THEMES[termTheme];

  return (
    <>
      <SiteHeader />
      <main className="terminal-shell-page">
        <div className="terminal-frame" style={{ background: palette.bg }}>
          <header className="terminal-toolbar">
            <div className="terminal-toolbar-left">
              <span className="term-title">
                <Icon name="terminal" size={15} />
                <strong>root@webterm</strong>
                <span className="term-path">{cwdDisplay}</span>
              </span>
              <span className="sandbox-pill" title="This terminal runs strictly in your browser using a simulated virtual filesystem stored in localStorage. No real host OS access.">
                <Icon name="shield" size={11} />
                <span>Sandboxed VFS · No host access</span>
              </span>
            </div>
            <div className="terminal-toolbar-right">
              <span className="term-stat" title="Virtual filesystem usage">
                {stats.files} files · {(stats.bytes / 1024).toFixed(1)} KB
              </span>
              <select
                className="term-select"
                aria-label="Terminal color theme"
                value={termTheme}
                onChange={(e) => setTermTheme(e.target.value as TermThemeKey)}
              >
                {Object.entries(TERM_THEMES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
              <div className="term-font-group" role="group" aria-label="Terminal font size">
                <button type="button" onClick={() => setFontSize((s) => Math.max(11, s - 1))} aria-label="Decrease font size">A−</button>
                <button type="button" onClick={() => setFontSize((s) => Math.min(20, s + 1))} aria-label="Increase font size">A+</button>
              </div>
              <button
                type="button"
                className="term-btn"
                onClick={() => sendQuickCommand("clear")}
                title="Clear terminal (Ctrl+L)"
              >
                Clear
              </button>
              <button
                type="button"
                className="term-btn danger"
                onClick={() => sendQuickCommand("resetfs")}
                title="Reset virtual filesystem to defaults"
              >
                <Icon name="rotateCcw" size={12} /> Reset FS
              </button>
            </div>
          </header>

          {showInfo && (
            <div className="terminal-quickbar" role="region" aria-label="Quick terminal commands">
              <span className="quickbar-label">Try:</span>
              {["ls -la", "neofetch", "tree", "cat README.md", "nano notes.txt", "echo \"Hello\" > hi.txt && cat hi.txt", "help"].map((cmd) => (
                <button key={cmd} type="button" className="quick-chip" onClick={() => sendQuickCommand(cmd)}>
                  {cmd}
                </button>
              ))}
              <button type="button" className="quick-dismiss" onClick={() => setShowInfo(false)} aria-label="Hide quick commands">
                <Icon name="close" size={12} />
              </button>
            </div>
          )}

          <div
            ref={hostRef}
            className="xterm-viewport-host"
            onClick={() => termRef.current?.focus()}
            aria-label="Interactive sandboxed Linux terminal"
          />

          {nano && (
            <div className="nano-overlay" role="dialog" aria-modal="true" aria-label={`Nano editor for ${nano.path}`}>
              <div className="nano-bar">
                <span>GNU nano (sandbox) 8.0</span>
                <strong>
                  {nano.path} {nano.content !== nano.original ? "● Modified" : ""}
                </strong>
                <span>{nano.content.split("\n").length} lines</span>
              </div>
              <textarea
                className="nano-textarea"
                value={nano.content}
                onChange={(e) => setNano({ ...nano, content: e.target.value })}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "s" || e.key.toLowerCase() === "o")) {
                    e.preventDefault();
                    saveNano();
                  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "x") {
                    e.preventDefault();
                    closeNano();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    closeNano();
                  } else if (e.key === "Tab") {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const next = nano.content.slice(0, start) + "  " + nano.content.slice(end);
                    setNano({ ...nano, content: next });
                    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 2; });
                  }
                }}
                autoFocus
                spellCheck={false}
                aria-label="File contents editor"
              />
              <div className="nano-status">{nanoStatus || "Ctrl+S Save · Ctrl+X Exit · Stored in browser localStorage"}</div>
              <div className="nano-footer">
                <button type="button" className="btn primary" onClick={saveNano}>
                  <Icon name="save" size={14} /> ^S Save
                </button>
                <button type="button" className="btn" onClick={closeNano}>
                  <Icon name="close" size={14} /> ^X Exit
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
