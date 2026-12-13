/**
 * GalaxyOS Sandboxed Virtual Filesystem (VFS)
 * ------------------------------------------------------------------
 * 100% simulated in browser memory and persisted to localStorage.
 * Has ZERO access to the user's real operating system, disk, or host.
 */

export type VfsNodeType = "file" | "dir";

export interface VfsNode {
  name: string;
  type: VfsNodeType;
  content?: string;
  children?: Record<string, VfsNode>;
  mode: string;
  owner: string;
  group: string;
  mtime: number;
}

const VFS_STORAGE_KEY = "galaxy_vfs_v1";
const VFS_CHANNEL = "galaxy-vfs-sync";

function file(name: string, content: string, mode = "-rw-r--r--", now = Date.now()): VfsNode {
  return { name, type: "file", content, mode, owner: "root", group: "root", mtime: now };
}

function dir(name: string, children: VfsNode[] = [], mode = "drwxr-xr-x", now = Date.now()): VfsNode {
  const map: Record<string, VfsNode> = {};
  for (const child of children) map[child.name] = child;
  return { name, type: "dir", children: map, mode, owner: "root", group: "root", mtime: now };
}

export function createDefaultVfs(): VfsNode {
  const now = Date.now();
  return dir("/", [
    dir("root", [
      file(
        "README.md",
        [
          "# GalaxyOS Sandboxed Terminal",
          "",
          "This is a **simulated Linux-like environment** running entirely in your browser.",
          "Your files are stored inside `localStorage` and synced with the File Explorer (`/files`).",
          "There is NO real access to your host OS, network interfaces, or real disk.",
          "",
          "## Quick Commands",
          "- `ls -la`          List files with permissions and sizes",
          "- `tree`            Display folder tree",
          "- `nano notes.txt`  Open the built-in editor",
          "- `echo \"hi\" > a.txt && cat a.txt`  Write & read a file",
          "- `neofetch`        Show GalaxyOS system info",
          "- `theme light`     Switch OS to light mode (or `theme dark`)",
          "- `wallpaper list`  List 4K & live wallpapers",
          "- `help`            Full command reference",
        ].join("\n"),
        "-rw-r--r--",
        now
      ),
      file(
        "welcome.txt",
        "Welcome to GalaxyOS v8.0 (Cinnamon Glass).\nTry `help` to see every supported command, or `nano notes.txt` to edit a file.\n",
        "-rw-r--r--",
        now
      ),
      file(
        "notes.txt",
        "My GalaxyOS Scratchpad\n----------------------\n- Customize desktop icons by dragging them anywhere\n- Toggle Edit Mode to hide or reorder dock & topbar buttons\n- Explore 4K anime & realistic wallpapers in Wallpaper Studio\n",
        "-rw-r--r--",
        now
      ),
      file(
        "todo.md",
        "# Todo\n- [x] Launch GalaxyOS v8\n- [x] Test sandboxed xterm.js terminal\n- [ ] Try `theme light` and `theme dark`\n- [ ] Create a script in ~/scripts/\n",
        "-rw-r--r--",
        now
      ),
      file(
        ".bashrc",
        "# GalaxyOS Virtual Shell RC\nexport USER=root\nexport HOSTNAME=webterm\nexport HOME=/root\nexport EDITOR=nano\nexport SHELL=/bin/websh\nalias ll='ls -la'\nalias la='ls -a'\n",
        "-rw-r--r--",
        now
      ),
      dir("Documents", [
        file(
          "shortcuts.txt",
          "Keyboard Shortcuts\n==================\nTerminal:\n  Tab          Autocomplete command or path\n  Up / Down    Browse command history\n  Ctrl+L       Clear terminal screen\n  Ctrl+C       Cancel current input\n  Ctrl+S       Save inside nano editor\n  Ctrl+X       Exit nano editor\n\nDesktop:\n  Alt+M        Toggle Linux Mint Menu\n  Double-click Titlebar to maximize window\n  Drag edges   Snap window left / right / top\n",
          "-rw-r--r--",
          now
        ),
        file(
          "journal.md",
          "# Study Notes\n\nWrite notes here or edit them inside the Utilities Hub or File Explorer.\n",
          "-rw-r--r--",
          now
        ),
      ], "drwxr-xr-x", now),
      dir("Projects", [
        file(
          "galaxy-info.json",
          JSON.stringify(
            {
              name: "GalaxyOS",
              version: "8.0.0",
              codename: "Cinnamon Glass",
              kernel: "websh-sandbox 6.8.0-browser",
              stack: ["Next.js", "React 19", "xterm.js", "PostgreSQL", "Drizzle ORM"],
              sandboxed: true,
            },
            null,
            2
          ) + "\n",
          "-rw-r--r--",
          now
        ),
      ], "drwxr-xr-x", now),
      dir("scripts", [
        file(
          "hello.sh",
          "#!/bin/websh\n# Simulated sample script (run with: cat scripts/hello.sh)\necho \"Hello from GalaxyOS virtual sandbox!\"\ndate\n",
          "-rwxr-xr-x",
          now
        ),
      ], "drwxr-xr-x", now),
      dir("Pictures", [
        file(
          "wallpapers.txt",
          "Bundled 4K Wallpapers:\n- sakura-observatory (Anime, 3840x2160, petals)\n- neon-rain (Anime, 3840x2160, rain)\n- cloud-sanctuary (Anime, 3840x2160, clouds)\n- lofi-rooftop (Anime, 3840x2160, rain)\n- alpine-mirror (Nature, 3840x2160)\n- desert-dunes (Nature, 3840x2160)\n- aurora (Nature, 3840x2160, live MP4/WebM)\n- ocean (Nature, 3840x2160, live MP4/WebM)\n- midnight (Abstract, 3840x2160)\n- liquid-glass (Abstract, 3840x2160)\n",
          "-rw-r--r--",
          now
        ),
      ], "drwxr-xr-x", now),
    ], "drwx------", now),
    dir("home", [
      dir("guest", [
        file("hello.txt", "Guest home directory inside GalaxyOS sandbox.\n", "-rw-r--r--", now),
      ], "drwxr-xr-x", now),
    ], "drwxr-xr-x", now),
    dir("etc", [
      file(
        "os-release",
        "PRETTY_NAME=\"GalaxyOS 8.0 Cinnamon Glass (Browser Sandbox)\"\nNAME=\"GalaxyOS\"\nVERSION_ID=\"8.0\"\nID=galaxyos\nID_LIKE=linuxmint\nHOME_URL=\"/os\"\n",
        "-rw-r--r--",
        now
      ),
      file("hostname", "webterm\n", "-rw-r--r--", now),
      file("hosts", "127.0.0.1\tlocalhost webterm galaxy.local\n::1\t\tlocalhost\n", "-rw-r--r--", now),
      file("motd", "GalaxyOS 8.0 virtual shell — simulated browser filesystem, no real host access.\n", "-rw-r--r--", now),
    ], "drwxr-xr-x", now),
    dir("var", [
      dir("log", [
        file("boot.log", "[  OK  ] Mounted virtual filesystem in localStorage.\n[  OK  ] Started Galaxy Wallpaper Engine (4K + Canvas2D).\n[  OK  ] Started Linux Mint Cinnamon Menu service.\n[  OK  ] Sandbox isolation active: 0 host bindings.\n", "-rw-r--r--", now),
        file("syslog", "webterm websh[1]: Interactive sandbox shell initialized.\n", "-rw-r--r--", now),
      ], "drwxr-xr-x", now),
    ], "drwxr-xr-x", now),
    dir("usr", [
      dir("bin", [
        file("websh", "[built-in shell binary]", "-rwxr-xr-x", now),
        file("nano", "[built-in modal editor]", "-rwxr-xr-x", now),
        file("neofetch", "[built-in system summary]", "-rwxr-xr-x", now),
      ], "drwxr-xr-x", now),
    ], "drwxr-xr-x", now),
    dir("tmp", [], "drwxrwxrwt", now),
  ], "drwxr-xr-x", now);
}

export function cloneVfs(node: VfsNode): VfsNode {
  return JSON.parse(JSON.stringify(node)) as VfsNode;
}

export function loadVfs(): VfsNode {
  if (typeof window === "undefined") return createDefaultVfs();
  try {
    const raw = localStorage.getItem(VFS_STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultVfs();
      localStorage.setItem(VFS_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as VfsNode;
    if (parsed && parsed.type === "dir" && parsed.children) return parsed;
  } catch {}
  return createDefaultVfs();
}

export function saveVfs(root: VfsNode, broadcast = true): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(VFS_STORAGE_KEY, JSON.stringify(root));
    if (broadcast && typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(VFS_CHANNEL);
      ch.postMessage({ type: "vfs-updated", at: Date.now() });
      ch.close();
    }
  } catch {}
}

export function subscribeVfs(callback: (root: VfsNode) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === VFS_STORAGE_KEY) callback(loadVfs());
  };
  window.addEventListener("storage", onStorage);
  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    ch = new BroadcastChannel(VFS_CHANNEL);
    ch.onmessage = () => callback(loadVfs());
  }
  return () => {
    window.removeEventListener("storage", onStorage);
    ch?.close();
  };
}

export function resetVfs(): VfsNode {
  const fresh = createDefaultVfs();
  saveVfs(fresh);
  return fresh;
}

export function resolvePath(cwd: string, target: string, home = "/root"): string {
  const input = (target || "").trim();
  if (!input || input === "~") return home;
  let combined: string;
  if (input.startsWith("~/")) combined = `${home}/${input.slice(2)}`;
  else if (input.startsWith("/")) combined = input;
  else combined = `${cwd === "/" ? "" : cwd}/${input}`;

  const parts = combined.split("/");
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") stack.pop();
    else stack.push(part);
  }
  return "/" + stack.join("/");
}

export function formatPromptPath(cwd: string, home = "/root"): string {
  if (cwd === home) return "~";
  if (cwd.startsWith(`${home}/`)) return `~${cwd.slice(home.length)}`;
  return cwd;
}

export function splitParent(absPath: string): { parent: string; name: string } {
  const clean = absPath.replace(/\/+$/, "") || "/";
  if (clean === "/") return { parent: "/", name: "/" };
  const idx = clean.lastIndexOf("/");
  return {
    parent: idx === 0 ? "/" : clean.slice(0, idx),
    name: clean.slice(idx + 1),
  };
}

export function getNode(root: VfsNode, absPath: string): VfsNode | null {
  const clean = resolvePath("/", absPath);
  if (clean === "/") return root;
  const parts = clean.slice(1).split("/");
  let current: VfsNode = root;
  for (const part of parts) {
    if (current.type !== "dir" || !current.children || !(part in current.children)) return null;
    current = current.children[part];
  }
  return current;
}

export function writeFileNode(
  root: VfsNode,
  absPath: string,
  content: string,
  append = false
): { ok: true; root: VfsNode } | { ok: false; error: string } {
  const clean = resolvePath("/", absPath);
  if (clean === "/") return { ok: false, error: "Is a directory" };
  const next = cloneVfs(root);
  const { parent, name } = splitParent(clean);
  if (!name || name.includes("/")) return { ok: false, error: "Invalid file name" };
  const parentNode = getNode(next, parent);
  if (!parentNode) return { ok: false, error: `No such directory: ${parent}` };
  if (parentNode.type !== "dir") return { ok: false, error: `Not a directory: ${parent}` };
  parentNode.children = parentNode.children || {};
  const existing = parentNode.children[name];
  if (existing && existing.type === "dir") return { ok: false, error: `${absPath}: Is a directory` };
  const body = append && existing ? (existing.content || "") + content : content;
  parentNode.children[name] = {
    name,
    type: "file",
    content: body,
    mode: existing?.mode || "-rw-r--r--",
    owner: "root",
    group: "root",
    mtime: Date.now(),
  };
  parentNode.mtime = Date.now();
  return { ok: true, root: next };
}

export function mkdirNode(
  root: VfsNode,
  absPath: string,
  recursive = false
): { ok: true; root: VfsNode } | { ok: false; error: string } {
  const clean = resolvePath("/", absPath);
  if (clean === "/") return recursive ? { ok: true, root } : { ok: false, error: "File exists" };
  const next = cloneVfs(root);
  const parts = clean.slice(1).split("/");
  let current = next;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const isLast = i === parts.length - 1;
    current.children = current.children || {};
    const existing = current.children[part];
    if (existing) {
      if (existing.type !== "dir") return { ok: false, error: `Not a directory: ${part}` };
      if (isLast && !recursive) return { ok: false, error: `cannot create directory '${absPath}': File exists` };
      current = existing;
    } else {
      if (!isLast && !recursive) return { ok: false, error: `cannot create directory '${absPath}': No such file or directory` };
      const created = dir(part, [], "drwxr-xr-x", Date.now());
      current.children[part] = created;
      current.mtime = Date.now();
      current = created;
    }
  }
  return { ok: true, root: next };
}

export function removeNode(
  root: VfsNode,
  absPath: string,
  recursive = false,
  force = false
): { ok: true; root: VfsNode } | { ok: false; error: string } {
  const clean = resolvePath("/", absPath);
  if (clean === "/") return { ok: false, error: "it is dangerous to operate recursively on '/' (refused in sandbox)" };
  const next = cloneVfs(root);
  const { parent, name } = splitParent(clean);
  const parentNode = getNode(next, parent);
  if (!parentNode || parentNode.type !== "dir" || !parentNode.children?.[name]) {
    return force ? { ok: true, root: next } : { ok: false, error: `cannot remove '${absPath}': No such file or directory` };
  }
  const target = parentNode.children[name];
  if (target.type === "dir" && !recursive) {
    return { ok: false, error: `cannot remove '${absPath}': Is a directory (use rm -r)` };
  }
  delete parentNode.children[name];
  parentNode.mtime = Date.now();
  return { ok: true, root: next };
}

export function copyOrMoveNode(
  root: VfsNode,
  srcAbs: string,
  dstAbs: string,
  move: boolean,
  recursive = false
): { ok: true; root: VfsNode } | { ok: false; error: string } {
  const srcClean = resolvePath("/", srcAbs);
  const dstClean = resolvePath("/", dstAbs);
  if (srcClean === "/") return { ok: false, error: "Cannot move or copy root '/'" };
  const next = cloneVfs(root);
  const srcNode = getNode(next, srcClean);
  if (!srcNode) return { ok: false, error: `cannot stat '${srcAbs}': No such file or directory` };
  if (!move && srcNode.type === "dir" && !recursive) return { ok: false, error: `-r not specified; omitting directory '${srcAbs}'` };
  if (dstClean === srcClean || dstClean.startsWith(`${srcClean}/`)) {
    return { ok: false, error: `cannot copy/move '${srcAbs}' into itself` };
  }
  const dstExisting = getNode(next, dstClean);
  let targetParentPath: string;
  let targetName: string;
  if (dstExisting && dstExisting.type === "dir") {
    targetParentPath = dstClean;
    targetName = srcNode.name;
  } else {
    const split = splitParent(dstClean);
    targetParentPath = split.parent;
    targetName = split.name;
  }
  const targetParent = getNode(next, targetParentPath);
  if (!targetParent || targetParent.type !== "dir") {
    return { ok: false, error: `target directory '${targetParentPath}' does not exist` };
  }
  const copy = cloneVfs(srcNode);
  copy.name = targetName;
  copy.mtime = Date.now();
  targetParent.children = targetParent.children || {};
  targetParent.children[targetName] = copy;
  targetParent.mtime = Date.now();
  if (move) {
    const { parent, name } = splitParent(srcClean);
    const oldParent = getNode(next, parent);
    if (oldParent?.children) {
      delete oldParent.children[name];
      oldParent.mtime = Date.now();
    }
  }
  return { ok: true, root: next };
}

export function countNodes(root: VfsNode): { files: number; dirs: number; bytes: number } {
  let files = 0;
  let dirs = 0;
  let bytes = 0;
  const walk = (node: VfsNode) => {
    if (node.type === "file") {
      files++;
      bytes += new Blob([node.content || ""]).size;
    } else {
      dirs++;
      for (const child of Object.values(node.children || {})) walk(child);
    }
  };
  walk(root);
  return { files, dirs, bytes };
}

export function nodeSize(node: VfsNode): number {
  if (node.type === "file") return (node.content || "").length;
  return Object.keys(node.children || {}).length * 4096 || 4096;
}
