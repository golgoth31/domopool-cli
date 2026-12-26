import assert from 'node:assert/strict';
import test from 'node:test';
import { createHomeStore } from './homeStore';
import type { BoxConfig } from './types';

function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<T>((ok, ko) => {
        resolve = ok;
        reject = ko;
    });
    return { promise, resolve, reject };
}

const config = (time: string): BoxConfig => ({ metrics: { time } });

function setup() {
    const loads: Array<ReturnType<typeof deferred<BoxConfig>>> = [];
    const store = createHomeStore({
        load: () => {
            const next = deferred<BoxConfig>();
            loads.push(next);
            return next.promise;
        },
        settle: () => Promise.resolve(),
        onChange: () => {},
    });
    return { store, loads };
}

test('a failed poll keeps the last config and reports the error', async () => {
    const { store, loads } = setup();
    const first = store.refresh();
    loads[0].resolve(config('a'));
    await first;
    const second = store.refresh();
    loads[1].reject(new Error('down'));
    await second;
    assert.deepEqual(store.state.config, config('a'));
    assert.equal(store.state.error, 'down');
    assert.ok(store.state.updatedAt);
});

test('an older response never replaces a newer one', async () => {
    const { store, loads } = setup();
    const older = store.refresh();
    const newer = store.refresh();
    loads[1].resolve(config('new'));
    loads[0].resolve(config('old'));
    await Promise.all([older, newer]);
    assert.deepEqual(store.state.config, config('new'));
});

test('poll does not pile up behind a slow request', () => {
    const { store, loads } = setup();
    void store.poll();
    void store.poll();
    assert.equal(loads.length, 1);
});

test('a failed command is reported and survives the next successful poll', async () => {
    const { store, loads } = setup();
    const result = store.run('ph', 'STOP PH', () => Promise.reject(new Error('refused')));
    assert.equal(store.state.pending, 'ph');
    assert.equal(await result, false);
    assert.equal(store.state.pending, null);
    assert.match(store.state.commandError ?? '', /STOP PH.*refused/);
    const poll = store.refresh();
    loads.at(-1)!.resolve(config('a'));
    await poll;
    assert.match(store.state.commandError ?? '', /STOP PH/);
});

test('only one command runs at a time and success refreshes the config', async () => {
    const { store, loads } = setup();
    let sent = 0;
    const send = () => {
        sent += 1;
        return Promise.resolve();
    };
    const first = store.run('dyn', 'DYN', send);
    assert.equal(await store.run('full', 'FULL', send), false);
    await new Promise((resolve) => setImmediate(resolve));
    loads[0].resolve(config('after'));
    assert.equal(await first, true);
    assert.equal(sent, 1);
    assert.deepEqual(store.state.config, config('after'));
});
