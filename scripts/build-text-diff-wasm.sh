#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CRATE="$ROOT/rust/text-diff"
TARGET="wasm32-unknown-unknown"
OUT="$ROOT/public/wasm"

if ! command -v cargo >/dev/null 2>&1; then
  echo "Rust/Cargo is not installed. Install Rust via rustup, then run: rustup target add $TARGET" >&2
  exit 127
fi
if ! rustup target list --installed 2>/dev/null | grep -qx "$TARGET"; then
  echo "Missing Rust target $TARGET. Install it with: rustup target add $TARGET" >&2
  exit 2
fi

cargo build --manifest-path "$CRATE/Cargo.toml" --release --target "$TARGET"
mkdir -p "$OUT"
cp "$CRATE/target/$TARGET/release/omen_text_diff.wasm" "$OUT/text_diff.wasm"
echo "Built $OUT/text_diff.wasm"
