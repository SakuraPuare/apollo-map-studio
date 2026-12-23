import type { ParamMap } from './parameters';

export type ExpressionEvaluation =
  | { ok: true; value: string }
  | { ok: false; kind: 'unknown'; name: string }
  | { ok: false; kind: 'invalid'; message: string };

type TokenType = 'number' | 'string' | 'identifier' | 'parameter' | 'operator';

interface Token {
  type: TokenType;
  value: string;
  position: number;
}

type ExpressionValue = number | string;

class ExpressionFailure extends Error {
  constructor(
    readonly kind: 'unknown' | 'invalid',
    message: string,
  ) {
    super(message);
  }
}

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toPrecision(15)));
}

function parseScalar(raw: string): ExpressionValue {
  const trimmed = raw.trim();
  if (NUMBER_PATTERN.test(trimmed)) {
    const value = Number(trimmed);
    if (Number.isFinite(value)) return value;
  }
  return raw;
}

function stringify(value: ExpressionValue): string {
  return typeof value === 'number' ? formatNumber(value) : value;
}

function toNumber(value: ExpressionValue, operator: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ExpressionFailure(
      'invalid',
      `Operator "${operator}" requires numeric operands (got "${stringify(value)}")`,
    );
  }
  return value;
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index] ?? '';
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (/[0-9.]/.test(char)) {
      const match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(index));
      if (!match) {
        throw new ExpressionFailure('invalid', `Unexpected character "${char}" at ${index}`);
      }
      tokens.push({ type: 'number', value: match[0], position: index });
      index += match[0].length;
      continue;
    }
    if (char === '$') {
      const match = /^\$([A-Za-z_][A-Za-z0-9_]*)/.exec(source.slice(index));
      if (!match) {
        throw new ExpressionFailure('invalid', `Invalid parameter reference at ${index}`);
      }
      tokens.push({ type: 'parameter', value: match[1] ?? '', position: index });
      index += match[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(index));
      const value = match?.[0] ?? char;
      tokens.push({ type: 'identifier', value, position: index });
      index += value.length;
      continue;
    }
    if (char === "'" || char === '"') {
      let cursor = index + 1;
      let value = '';
      while (cursor < source.length && source[cursor] !== char) {
        value += source[cursor];
        cursor += 1;
      }
      if (cursor >= source.length) {
        throw new ExpressionFailure('invalid', `Unterminated string literal at ${index}`);
      }
      tokens.push({ type: 'string', value, position: index });
      index = cursor + 1;
      continue;
    }
    if ('+-*/%^(),'.includes(char)) {
      tokens.push({ type: 'operator', value: char, position: index });
      index += 1;
      continue;
    }
    throw new ExpressionFailure('invalid', `Unexpected character "${char}" at ${index}`);
  }
  return tokens;
}

const FUNCTIONS: Record<
  string,
  { min: number; max: number; apply: (...args: number[]) => number }
> = {
  sin: { min: 1, max: 1, apply: Math.sin },
  cos: { min: 1, max: 1, apply: Math.cos },
  tan: { min: 1, max: 1, apply: Math.tan },
  asin: { min: 1, max: 1, apply: Math.asin },
  acos: { min: 1, max: 1, apply: Math.acos },
  atan: { min: 1, max: 1, apply: Math.atan },
  atan2: { min: 2, max: 2, apply: Math.atan2 },
  sqrt: { min: 1, max: 1, apply: Math.sqrt },
  abs: { min: 1, max: 1, apply: Math.abs },
  pow: { min: 2, max: 2, apply: Math.pow },
  min: { min: 2, max: Number.POSITIVE_INFINITY, apply: Math.min },
  max: { min: 2, max: Number.POSITIVE_INFINITY, apply: Math.max },
  floor: { min: 1, max: 1, apply: Math.floor },
  ceil: { min: 1, max: 1, apply: Math.ceil },
  round: { min: 1, max: 1, apply: Math.round },
  log: { min: 1, max: 1, apply: Math.log },
  log10: { min: 1, max: 1, apply: Math.log10 },
  exp: { min: 1, max: 1, apply: Math.exp },
};

class ExpressionParser {
  private index = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly params: ParamMap,
  ) {}

  parse(): ExpressionValue {
    const value = this.parseAdditive();
    const extra = this.peek();
    if (extra) {
      throw new ExpressionFailure(
        'invalid',
        `Unexpected token "${extra.value}" at ${extra.position}`,
      );
    }
    return value;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private next(): Token {
    const token = this.tokens[this.index];
    if (!token) throw new ExpressionFailure('invalid', 'Unexpected end of expression');
    this.index += 1;
    return token;
  }

  private matchOperator(operators: string): string | undefined {
    const token = this.peek();
    if (token?.type === 'operator' && operators.includes(token.value)) {
      this.index += 1;
      return token.value;
    }
    return undefined;
  }

  private expectOperator(value: string): void {
    const token = this.peek();
    if (token?.type !== 'operator' || token.value !== value) {
      throw new ExpressionFailure(
        'invalid',
        `Expected "${value}"${token ? ` but found "${token.value}"` : ' but expression ended'}`,
      );
    }
    this.index += 1;
  }

  private parseAdditive(): ExpressionValue {
    let left = this.parseMultiplicative();
    for (;;) {
      const operator = this.matchOperator('+-');
      if (!operator) return left;
      const right = this.parseMultiplicative();
      if (operator === '+') {
        left =
          typeof left === 'string' || typeof right === 'string'
            ? `${stringify(left)}${stringify(right)}`
            : left + right;
      } else {
        left = toNumber(left, operator) - toNumber(right, operator);
      }
    }
  }

  private parseMultiplicative(): ExpressionValue {
    let left = this.parseUnary();
    for (;;) {
      const operator = this.matchOperator('*/%');
      if (!operator) return left;
      const right = this.parseUnary();
      const a = toNumber(left, operator);
      const b = toNumber(right, operator);
      if (operator === '*') left = a * b;
      else if (operator === '/') left = a / b;
      else left = a % b;
    }
  }

  private parseUnary(): ExpressionValue {
    const operator = this.matchOperator('+-');
    if (!operator) return this.parsePower();
    const operand = toNumber(this.parseUnary(), operator);
    return operator === '-' ? -operand : operand;
  }

  private parsePower(): ExpressionValue {
    const base = this.parsePrimary();
    const operator = this.matchOperator('^');
    if (!operator) return base;
    const exponent = this.parseUnary();
    return Math.pow(toNumber(base, operator), toNumber(exponent, operator));
  }

  private parsePrimary(): ExpressionValue {
    const token = this.next();
    if (token.type === 'number') return Number(token.value);
    if (token.type === 'string') return token.value;
    if (token.type === 'parameter') {
      const raw = this.params.get(token.value);
      if (raw === undefined) throw new ExpressionFailure('unknown', token.value);
      return parseScalar(raw);
    }
    if (token.type === 'identifier') {
      if (this.matchOperator('(')) {
        return this.parseFunctionCall(token.value);
      }
      const raw = this.params.get(token.value);
      if (raw !== undefined) return parseScalar(raw);
      if (token.value === 'pi') return Math.PI;
      if (token.value === 'e') return Math.E;
      return token.value;
    }
    if (token.type === 'operator' && token.value === '(') {
      const value = this.parseAdditive();
      this.expectOperator(')');
      return value;
    }
    throw new ExpressionFailure(
      'invalid',
      `Unexpected token "${token.value}" at ${token.position}`,
    );
  }

  private parseFunctionCall(name: string): ExpressionValue {
    const args: number[] = [];
    if (!this.matchOperator(')')) {
      for (;;) {
        args.push(toNumber(this.parseAdditive(), `${name}()`));
        if (this.matchOperator(')')) break;
        this.expectOperator(',');
      }
    }
    const definition = FUNCTIONS[name];
    if (!definition) {
      throw new ExpressionFailure('invalid', `Unknown function "${name}"`);
    }
    if (args.length < definition.min || args.length > definition.max) {
      throw new ExpressionFailure(
        'invalid',
        `Function "${name}" received ${args.length} argument(s)`,
      );
    }
    return definition.apply(...args);
  }
}

/** Evaluate an OpenSCENARIO `${...}` expression (arithmetic, parentheses, `$param`, `pi`, functions). */
export function evaluateParameterExpression(
  source: string,
  params: ParamMap,
): ExpressionEvaluation {
  const trimmed = source.trim();
  if (trimmed === '') return { ok: false, kind: 'invalid', message: 'Empty expression' };
  try {
    const tokens = tokenize(trimmed);
    const parser = new ExpressionParser(tokens, params);
    const value = parser.parse();
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        return { ok: false, kind: 'invalid', message: 'Expression produced a non-finite number' };
      }
      return { ok: true, value: formatNumber(value) };
    }
    return { ok: true, value };
  } catch (error) {
    if (error instanceof ExpressionFailure) {
      if (error.kind === 'unknown') return { ok: false, kind: 'unknown', name: error.message };
      return { ok: false, kind: 'invalid', message: error.message };
    }
    return {
      ok: false,
      kind: 'invalid',
      message: error instanceof Error ? error.message : 'Invalid expression',
    };
  }
}
