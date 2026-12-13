# Omen Text Diff Rust/WASM module

This crate implements the line-level LCS diff in Rust. It has no third-party dependencies and bounds input to 500 KB total, 2,000 lines per side, and four million LCS cells to prevent unbounded CPU/memory use.

## Requirements and build

Install Rust with rustup, then install the WASM target:

```sh
rustup target add wasm32-unknown-unknown
cargo test --manifest-path rust/text-diff/Cargo.toml
npm run build:wasm
```

`npm run build:wasm` runs `scripts/build-text-diff-wasm.sh`, which compiles the crate to `wasm32-unknown-unknown` and copies `omen_text_diff.wasm` to `public/wasm/text_diff.wasm`. No wasm-bindgen/wasm-pack or npm dependency is needed. The app's dedicated worker fetches and instantiates that exact WASM file only when the user runs Text Diff Lab.

The C ABI exports `memory`, `omen_alloc`, `omen_free`, and `omen_diff`. The diff function returns a packed `u64` (output pointer in upper 32 bits; UTF-8 length in lower 32 bits). This crate exposes no filesystem, network, DOM, or JavaScript imports. The input is user's text and remains in the browser.

If the compiled artifact is not present, the app explicitly reports **JavaScript fallback · Rust module not built** and uses a bounded implementation in a dedicated Web Worker. It does not label fallback output as Rust output. Larger input sizes may be refused in fallback mode.
