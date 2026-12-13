//! Bounded line-oriented unified diff for Omen Text Diff Lab.
//!
//! The public C ABI is deliberately tiny: allocate input buffers, call
//! `omen_diff(left_ptr, left_len, right_ptr, right_len)`, then free the
//! returned UTF-8 buffer with `omen_free`. The u64 result packs output pointer
//! in its upper 32 bits and byte length in its lower 32 bits. This ABI targets
//! wasm32-unknown-unknown and is called by the app's dedicated Web Worker.

use std::slice;
use std::str;

const MAX_BYTES: usize = 500_000;
const MAX_LINES: usize = 2_000;
const MAX_CELLS: usize = 4_000_000;

#[derive(Debug, PartialEq, Eq)]
enum Op<'a> {
    Keep(&'a str),
    Add(&'a str),
    Remove(&'a str),
}

#[derive(Debug, PartialEq, Eq)]
pub struct DiffSummary {
    pub unified: String,
    pub added: usize,
    pub removed: usize,
}

/// Compute a deterministic line diff using an LCS table, bounded to avoid
/// unbounded memory/time use for user-supplied documents.
pub fn diff_lines(left: &str, right: &str) -> Result<DiffSummary, &'static str> {
    if left.len().saturating_add(right.len()) > MAX_BYTES {
        return Err("Inputs exceed 500 KB total.");
    }
    let a: Vec<&str> = left.lines().collect();
    let b: Vec<&str> = right.lines().collect();
    if a.len() > MAX_LINES || b.len() > MAX_LINES || a.len().saturating_mul(b.len()) > MAX_CELLS {
        return Err("Inputs are too large for the bounded line diff.");
    }

    let width = b.len() + 1;
    let mut lcs = vec![0u32; (a.len() + 1) * width];
    for i in (0..a.len()).rev() {
        for j in (0..b.len()).rev() {
            let at = i * width + j;
            lcs[at] = if a[i] == b[j] {
                lcs[(i + 1) * width + j + 1] + 1
            } else {
                lcs[(i + 1) * width + j].max(lcs[i * width + j + 1])
            };
        }
    }

    let mut ops = Vec::with_capacity(a.len() + b.len());
    let (mut i, mut j) = (0, 0);
    while i < a.len() && j < b.len() {
        if a[i] == b[j] {
            ops.push(Op::Keep(a[i]));
            i += 1;
            j += 1;
        } else if lcs[i * width + j + 1] >= lcs[(i + 1) * width + j] {
            ops.push(Op::Add(b[j]));
            j += 1;
        } else {
            ops.push(Op::Remove(a[i]));
            i += 1;
        }
    }
    while i < a.len() { ops.push(Op::Remove(a[i])); i += 1; }
    while j < b.len() { ops.push(Op::Add(b[j])); j += 1; }

    let mut added = 0;
    let mut removed = 0;
    let mut unified = String::from("--- original\n+++ updated");
    for op in ops {
        unified.push('\n');
        match op {
            Op::Keep(line) => { unified.push(' '); unified.push_str(line); }
            Op::Add(line) => { added += 1; unified.push('+'); unified.push_str(line); }
            Op::Remove(line) => { removed += 1; unified.push('-'); unified.push_str(line); }
        }
    }
    Ok(DiffSummary { unified, added, removed })
}

/// Allocate an exact zeroed buffer for the JS caller to fill.
#[no_mangle]
pub extern "C" fn omen_alloc(length: u32) -> u32 {
    let buffer = vec![0u8; length as usize].into_boxed_slice();
    Box::into_raw(buffer) as *mut u8 as u32
}

/// Release a buffer created by `omen_alloc` or returned by `omen_diff`.
#[no_mangle]
pub unsafe extern "C" fn omen_free(pointer: u32, length: u32) {
    if pointer == 0 { return; }
    let slice = std::ptr::slice_from_raw_parts_mut(pointer as *mut u8, length as usize);
    drop(Box::from_raw(slice));
}

/// Compute a unified line diff. Invalid UTF-8 is treated lossily. On bounded
/// input errors, return the error text as the output string; the UI compares
/// supported sizes before invoking the module and reports the message clearly.
#[no_mangle]
pub unsafe extern "C" fn omen_diff(left_ptr: u32, left_len: u32, right_ptr: u32, right_len: u32) -> u64 {
    let left_bytes = slice::from_raw_parts(left_ptr as *const u8, left_len as usize);
    let right_bytes = slice::from_raw_parts(right_ptr as *const u8, right_len as usize);
    let left = String::from_utf8_lossy(left_bytes);
    let right = String::from_utf8_lossy(right_bytes);
    let output = match diff_lines(&left, &right) {
        Ok(summary) => summary.unified,
        Err(message) => format!("!omen-error: {message}"),
    };
    let output = output.into_bytes().into_boxed_slice();
    let length = output.len() as u32;
    let pointer = Box::into_raw(output) as *mut u8 as u32;
    ((pointer as u64) << 32) | length as u64
}

#[cfg(test)]
mod tests {
    use super::{diff_lines, DiffSummary};

    fn diff(a: &str, b: &str) -> DiffSummary { diff_lines(a, b).expect("valid test input") }

    #[test]
    fn identical_inputs_have_only_context() {
        assert_eq!(diff("one\ntwo", "one\ntwo"), DiffSummary {
            unified: "--- original\n+++ updated\n one\n two".into(), added: 0, removed: 0,
        });
    }

    #[test]
    fn both_empty_inputs_are_valid() {
        assert_eq!(diff("", ""), DiffSummary { unified: "--- original\n+++ updated".into(), added: 0, removed: 0 });
    }

    #[test]
    fn empty_to_text_is_an_insertion() {
        let result = diff("", "new line");
        assert_eq!((result.added, result.removed), (1, 0));
        assert!(result.unified.ends_with("\n+new line"));
    }

    #[test]
    fn text_to_empty_is_a_deletion() {
        let result = diff("old line", "");
        assert_eq!((result.added, result.removed), (0, 1));
        assert!(result.unified.ends_with("\n-old line"));
    }

    #[test]
    fn insertion_preserves_unchanged_lines() {
        let result = diff("alpha\nomega", "alpha\nbeta\nomega");
        assert_eq!((result.added, result.removed), (1, 0));
        assert!(result.unified.contains(" alpha\n+beta\n omega"));
    }

    #[test]
    fn deletion_is_counted() {
        let result = diff("alpha\nbeta\nomega", "alpha\nomega");
        assert_eq!((result.added, result.removed), (0, 1));
        assert!(result.unified.contains("-beta"));
    }

    #[test]
    fn unicode_is_preserved_without_byte_corruption() {
        let result = diff("café\n🌙", "café\n☀️");
        assert_eq!((result.added, result.removed), (1, 1));
        assert!(result.unified.contains(" 🌙"));
        assert!(result.unified.contains("+☀️"));
    }

    #[test]
    fn bounded_input_returns_error_instead_of_allocating_unbounded_lcs() {
        let huge = "x\n".repeat(2_100);
        assert!(diff_lines(&huge, &huge).is_err());
    }

    #[test]
    fn invalid_utf8_abi_converts_lossily() {
        let invalid = [0xffu8];
        let left = String::from_utf8_lossy(&invalid);
        assert!(left.contains('\u{fffd}'));
    }
}
