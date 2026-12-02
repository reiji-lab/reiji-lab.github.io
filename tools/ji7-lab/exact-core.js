const PRIMES = [2n, 3n, 5n, 7n];

export function absBig(n) { return n < 0n ? -n : n; }
export function gcd(a, b) {
  a = absBig(a); b = absBig(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
export function lcm(a, b) { return absBig(a / gcd(a, b) * b); }
export function mod(a, n) { const r = a % n; return r < 0n ? r + n : r; }
export function powBig(base, exponent) {
  if (exponent < 0n) throw new RangeError('powBig exponent must be non-negative');
  let result = 1n;
  while (exponent) {
    if (exponent & 1n) result *= base;
    base *= base;
    exponent >>= 1n;
  }
  return result;
}

export class Rational {
  constructor(num, den = 1n) {
    num = BigInt(num); den = BigInt(den);
    if (den === 0n) throw new RangeError('zero denominator');
    if (den < 0n) { num = -num; den = -den; }
    const g = gcd(num, den);
    this.num = num / g;
    this.den = den / g;
    Object.freeze(this);
  }
  mul(other) { other = Rational.from(other); return new Rational(this.num * other.num, this.den * other.den); }
  div(other) { other = Rational.from(other); return new Rational(this.num * other.den, this.den * other.num); }
  add(other) { other = Rational.from(other); return new Rational(this.num * other.den + other.num * this.den, this.den * other.den); }
  equals(other) { other = Rational.from(other); return this.num === other.num && this.den === other.den; }
  toString() { return `${this.num}/${this.den}`; }
  static from(value) { return value instanceof Rational ? value : new Rational(value); }
}

export class Monzo {
  constructor(a = 0n, b = 0n, c = 0n, d = 0n) {
    this.exponents = [a, b, c, d].map(BigInt);
    Object.freeze(this.exponents); Object.freeze(this);
  }
  static from(value) {
    if (value instanceof Monzo) return value;
    if (!Array.isArray(value) || value.length !== 4) throw new TypeError('Monzo requires [a,b,c,d]');
    return new Monzo(...value);
  }
  static parse(text) {
    const parts = String(text).replace(/[\[\]]/g, '').split(/[\s,]+/).filter(Boolean);
    if (parts.length !== 4 || parts.some(x => !/^[+-]?\d+$/.test(x))) throw new TypeError('4 integer exponents required');
    return Monzo.from(parts.map(BigInt));
  }
  ratio() {
    let num = 1n, den = 1n;
    this.exponents.forEach((e, i) => e >= 0n ? num *= powBig(PRIMES[i], e) : den *= powBig(PRIMES[i], -e));
    return new Rational(num, den);
  }
  transpose(other) {
    other = Monzo.from(other);
    return Monzo.from(this.exponents.map((e, i) => e + other.exponents[i]));
  }
  toString() { return `[${this.exponents.join(',')}]`; }
}

// ExactPhase stores ζ_order^exponent. No cyclotomic expansion is performed.
export class ExactPhase {
  constructor(increment, offset = new Rational(0n)) {
    increment = Rational.from(increment); offset = Rational.from(offset);
    const order = lcm(increment.den, offset.den);
    this.order = order;
    this.step = mod(increment.num * (order / increment.den), order);
    this.exponent = mod(offset.num * (order / offset.den), order);
  }
  static fromFrequencyRatio(baseNum, baseDen, frequencyRatio, sampleRate, offset = new Rational(0n)) {
    const base = new Rational(baseNum, baseDen);
    const ratio = Rational.from(frequencyRatio);
    const increment = base.mul(ratio).div(new Rational(sampleRate));
    return new ExactPhase(increment, offset);
  }
  symbol() { return { order: this.order, exponent: this.exponent }; }
  symbolAt(sampleIndex) { return { order: this.order, exponent: mod(this.exponent + BigInt(sampleIndex) * this.step, this.order) }; }
  advance(count = 1n) { this.exponent = mod(this.exponent + BigInt(count) * this.step, this.order); return this.symbol(); }
  clone() { const p = Object.create(ExactPhase.prototype); p.order = this.order; p.step = this.step; p.exponent = this.exponent; return p; }
}

function bitLength(n) { n = absBig(n); return n === 0n ? 0 : n.toString(2).length; }
// Deliberately one-way: only rendering receives this approximation.
export function rationalToNumber(num, den) {
  num = BigInt(num); den = BigInt(den);
  const sign = (num < 0n) !== (den < 0n) ? -1 : 1;
  num = absBig(num); den = absBig(den);
  const shift = Math.max(0, Math.max(bitLength(num), bitLength(den)) - 52);
  return sign * Number(num >> BigInt(shift)) / Number(den >> BigInt(shift));
}
export function renderSine(symbol) { return Math.sin(2 * Math.PI * rationalToNumber(symbol.exponent, symbol.order)); }

export const PRESETS = [
  { name: '1/1', monzo: [0, 0, 0, 0] },
  { name: '3/2', monzo: [-1, 1, 0, 0] },
  { name: '5/4', monzo: [-2, 0, 1, 0] },
  { name: '7/4', monzo: [-2, 0, 0, 1] },
  { name: '81/80 comma', monzo: [-4, 4, -1, 0] },
  { name: '64/63 comma', monzo: [6, -2, 0, -1] }
];

export function runSelfTests(sampleRate = 48000n) {
  const results = [];
  const test = (name, fn) => { try { fn(); results.push({ name, ok: true }); } catch (error) { results.push({ name, ok: false, detail: error.message }); } };
  const eq = (actual, expected) => { if (String(actual) !== String(expected)) throw new Error(`${actual} ≠ ${expected}`); };
  test('1/1 ratio', () => eq(Monzo.from([0,0,0,0]).ratio(), '1/1'));
  test('3/2 ratio', () => eq(Monzo.from([-1,1,0,0]).ratio(), '3/2'));
  test('5/4 ratio', () => eq(Monzo.from([-2,0,1,0]).ratio(), '5/4'));
  test('7/4 ratio', () => eq(Monzo.from([-2,0,0,1]).ratio(), '7/4'));
  test('syntonic comma 81/80', () => eq(Monzo.from([-4,4,-1,0]).ratio(), '81/80'));
  test('septimal comma 64/63', () => eq(Monzo.from([6,-2,0,-1]).ratio(), '64/63'));
  test('transposition is exact multiplication', () => {
    const x = Monzo.from([-1,1,0,0]), t = Monzo.from([-2,0,1,0]);
    eq(x.transpose(t).ratio(), x.ratio().mul(t.ratio()));
  });
  test('A=438 phase increment is rational', () => {
    const p = ExactPhase.fromFrequencyRatio(438n, 1n, new Rational(3n,2n), sampleRate);
    eq(new Rational(p.step, p.order), new Rational(657n, sampleRate));
  });
  test('phase(n) equals integer modular product', () => {
    const p = ExactPhase.fromFrequencyRatio(438n, 1n, new Rational(7n,4n), sampleRate, new Rational(1n,11n));
    const n = 123456789n, s = p.symbolAt(n);
    eq(s.exponent, mod(p.exponent + n * p.step, p.order));
  });
  test('advance and closed form agree', () => {
    const p = ExactPhase.fromFrequencyRatio(438n,1n,new Rational(81n,80n),sampleRate);
    const expected = p.symbolAt(9999n); p.advance(9999n);
    eq(p.exponent, expected.exponent);
  });
  test('rendering cannot mutate exact phase', () => {
    const p = ExactPhase.fromFrequencyRatio(438n,1n,new Rational(5n,4n),sampleRate);
    const before = `${p.exponent}/${p.order}`; renderSine(p.symbol());
    eq(`${p.exponent}/${p.order}`, before);
  });
  test('large arbitrary 7-limit Monzo remains reduced', () => {
    const r = Monzo.from([37,-23,11,-5]).ratio();
    eq(gcd(r.num, r.den), 1n);
  });
  return results;
}
