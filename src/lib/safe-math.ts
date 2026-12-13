/**
 * Safe arithmetic expression evaluator.
 *
 * Replaces every `Function("...")` / eval-style calculator in the codebase.
 * This is a small recursive-descent parser that ONLY understands numbers and
 * the operators + - * / % ^ ( ) — no identifiers, no property access, no
 * function calls, no code execution of any kind. Anything outside that
 * grammar is rejected.
 *
 * Grammar (precedence low → high):
 *   expr    := term (("+" | "-") term)*
 *   term    := factor (("*" | "/" | "%") factor)*
 *   factor  := unary ("^" factor)?          // right-associative
 *   unary   := ("-" | "+") unary | primary
 *   primary := NUMBER | "(" expr ")"
 */

export type SafeMathResult = { ok: true; value: number } | { ok: false; error: string };

const MAX_INPUT_LENGTH = 200;
const MAX_DEPTH = 32;

class Parser {
  private pos = 0;
  private depth = 0;

  constructor(private readonly input: string) {}

  parse(): number {
    const value = this.parseExpr();
    this.skipSpaces();
    if (this.pos !== this.input.length) {
      throw new Error(`Unexpected character "${this.input[this.pos]}" at position ${this.pos}`);
    }
    return value;
  }

  private skipSpaces() {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos])) this.pos++;
  }

  private peek(): string {
    this.skipSpaces();
    return this.pos < this.input.length ? this.input[this.pos] : "";
  }

  private consume(expected?: string): string {
    const ch = this.peek();
    if (expected && ch !== expected) throw new Error(`Expected "${expected}"`);
    if (!ch) throw new Error("Unexpected end of expression");
    this.pos++;
    return ch;
  }

  private parseExpr(): number {
    let value = this.parseTerm();
    for (;;) {
      const ch = this.peek();
      if (ch === "+" || ch === "-") {
        this.consume();
        const rhs = this.parseTerm();
        value = ch === "+" ? value + rhs : value - rhs;
      } else {
        return value;
      }
    }
  }

  private parseTerm(): number {
    let value = this.parseFactor();
    for (;;) {
      const ch = this.peek();
      if (ch === "*" || ch === "/" || ch === "%") {
        this.consume();
        const rhs = this.parseFactor();
        if (ch === "*") value = value * rhs;
        else if (ch === "/") {
          if (rhs === 0) throw new Error("Division by zero");
          value = value / rhs;
        } else {
          if (rhs === 0) throw new Error("Modulo by zero");
          value = value % rhs;
        }
      } else {
        return value;
      }
    }
  }

  private parseFactor(): number {
    const base = this.parseUnary();
    if (this.peek() === "^") {
      this.consume();
      const exponent = this.parseFactor(); // right-associative
      const result = Math.pow(base, exponent);
      if (!Number.isFinite(result)) throw new Error("Result is not a finite number");
      return result;
    }
    return base;
  }

  private parseUnary(): number {
    const ch = this.peek();
    if (ch === "-") {
      this.consume();
      return -this.parseUnary();
    }
    if (ch === "+") {
      this.consume();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const ch = this.peek();
    if (ch === "(") {
      if (++this.depth > MAX_DEPTH) throw new Error("Expression is nested too deeply");
      this.consume("(");
      const value = this.parseExpr();
      this.consume(")");
      this.depth--;
      return value;
    }
    return this.parseNumber();
  }

  private parseNumber(): number {
    this.skipSpaces();
    const start = this.pos;
    let seenDigit = false;
    let seenDot = false;
    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch >= "0" && ch <= "9") {
        seenDigit = true;
        this.pos++;
      } else if (ch === "." && !seenDot) {
        seenDot = true;
        this.pos++;
      } else {
        break;
      }
    }
    if (!seenDigit) throw new Error("Expected a number");
    const value = Number(this.input.slice(start, this.pos));
    if (!Number.isFinite(value)) throw new Error("Number is too large");
    return value;
  }
}

/**
 * Evaluate a calculator expression safely.
 * Accepts × ÷ − unicode operators as aliases. Returns a structured result
 * instead of throwing so callers can show honest error states.
 */
export function evaluateExpression(raw: string): SafeMathResult {
  const clean = raw
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .trim();

  if (!clean) return { ok: false, error: "Enter an expression." };
  if (clean.length > MAX_INPUT_LENGTH) return { ok: false, error: "Expression is too long." };
  if (!/^[0-9+\-*/().%^×÷−\s]+$/.test(clean)) {
    return { ok: false, error: "Only numbers and + − × ÷ % ^ ( ) are allowed." };
  }
  if (!/[+\-*/%^×÷−]/.test(clean)) {
    const asNumber = Number(clean);
    return Number.isFinite(asNumber)
      ? { ok: true, value: asNumber }
      : { ok: false, error: "That is not a valid number." };
  }

  try {
    const value = new Parser(clean).parse();
    if (!Number.isFinite(value)) return { ok: false, error: "Result is not a finite number." };
    return { ok: true, value };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not evaluate that expression." };
  }
}

/** Convenience wrapper for one-line displays (Spotlight, Ciri). Returns "" when not evaluable. */
export function evaluateExpressionText(raw: string): string {
  const result = evaluateExpression(raw);
  if (!result.ok) return "";
  return String(Number(result.value.toFixed(8)));
}
