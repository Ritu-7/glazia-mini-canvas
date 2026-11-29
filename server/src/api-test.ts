/**
 * api-test.ts — Quick validation of Zod schemas and route logic without DB.
 * Run: npx ts-node src/api-test.ts
 */
import {
  createCanvasSchema,
  updateCanvasSchema,
  idParamSchema,
  elementSchema,
} from './schemas/canvas.schema';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✅  ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ❌  ${name}: ${(err as Error).message}`);
    failed++;
  }
}

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(msg);
}

// ── idParamSchema ─────────────────────────────────────────────────────────────
console.log('\n── idParamSchema ──');
test('valid 24-char hex ObjectId', () => {
  const r = idParamSchema.safeParse({ id: '507f1f77bcf86cd799439011' });
  assert(r.success, 'should pass');
});
test('rejects short id', () => {
  const r = idParamSchema.safeParse({ id: 'abc123' });
  assert(!r.success, 'should fail');
});

// ── elementSchema ─────────────────────────────────────────────────────────────
console.log('\n── elementSchema ──');
test('valid rect element', () => {
  const r = elementSchema.safeParse({ id: 'x1', type: 'rect', x: 10, y: 20, width: 100, height: 60, rotation: 0, fill: '#ff0000' });
  assert(r.success, 'should pass');
});
test('valid circle element', () => {
  const r = elementSchema.safeParse({ id: 'x2', type: 'circle', x: 50, y: 50, radius: 30, rotation: 0, fill: '#00ff00' });
  assert(r.success, 'should pass');
});
test('valid text element', () => {
  const r = elementSchema.safeParse({ id: 'x3', type: 'text', x: 10, y: 10, text: 'Hello', fontSize: 14, rotation: 0, fill: '#000' });
  assert(r.success, 'should pass');
});
test('rect missing width rejects', () => {
  const r = elementSchema.safeParse({ id: 'x4', type: 'rect', x: 10, y: 20, height: 60, rotation: 0, fill: '#f00' });
  assert(!r.success, 'should fail without width');
});
test('unknown type rejects', () => {
  const r = elementSchema.safeParse({ id: 'x5', type: 'polygon', x: 0, y: 0, rotation: 0, fill: '#f00' });
  assert(!r.success, 'should fail');
});

// ── createCanvasSchema ────────────────────────────────────────────────────────
console.log('\n── createCanvasSchema ──');
test('valid create with defaults', () => {
  const r = createCanvasSchema.safeParse({ name: 'My Canvas' });
  assert(r.success && r.data.width === 1200 && r.data.height === 700, 'should have defaults');
});
test('empty name rejects', () => {
  const r = createCanvasSchema.safeParse({ name: '' });
  assert(!r.success, 'should fail');
});
test('whitespace-only name rejects', () => {
  const r = createCanvasSchema.safeParse({ name: '   ' });
  assert(!r.success, 'should fail');
});

// ── updateCanvasSchema ────────────────────────────────────────────────────────
console.log('\n── updateCanvasSchema ──');
test('update with only elements is valid', () => {
  const r = updateCanvasSchema.safeParse({ elements: [] });
  assert(r.success, 'should pass');
});
test('update with invalid element fails', () => {
  const r = updateCanvasSchema.safeParse({ elements: [{ id: 'bad', type: 'rect', x: 0, y: 0, rotation: 0, fill: '#f00' }] });
  assert(!r.success, 'should fail — rect missing width/height');
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n── Results: ${passed} passed, ${failed} failed ──\n`);
if (failed > 0) process.exit(1);
