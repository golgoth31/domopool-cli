import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeConfig, encodePump, encodeRelay } from './box';

const bytes = (value: Uint8Array) => Array.from(value);

test('encodePump sends the timing of each pump button', () => {
    assert.deepEqual(bytes(encodePump('dyn')), [0x48, 1]);
    assert.deepEqual(bytes(encodePump('half')), [0x48, 2]);
    assert.deepEqual(bytes(encodePump('full')), [0x48, 3]);
});

test('encodeRelay sends relay, state and duration', () => {
    assert.deepEqual(bytes(encodeRelay('filter', true, 30)), [0x08, 1, 0x18, 30]);
    assert.deepEqual(bytes(encodeRelay('ph', false, 50)), [0x08, 2, 0x10, 2]);
});

test('encodeRelay keeps the duration an integer between 0 and 300', () => {
    assert.deepEqual(encodeRelay('ch', true, -10), encodeRelay('ch', true, 0));
    assert.deepEqual(encodeRelay('ch', true, 12.5), encodeRelay('ch', true, 12));
    assert.deepEqual(encodeRelay('ch', true, 4000), encodeRelay('ch', true, 300));
    assert.deepEqual(encodeRelay('ch', true, Number.NaN), encodeRelay('ch', true, 0));
});

test('decodeConfig rejects truncated data', () => {
    assert.throws(() => decodeConfig(new Uint8Array([0x42, 0x20])));
});
