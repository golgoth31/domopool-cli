import assert from 'node:assert/strict';
import test from 'node:test';
import { isIP } from './ip';
import { ipError, numberError } from './validate';

test('isIP accepts box addresses', () => {
    for (const value of ['192.168.11.183', '255.255.255.0', '::', '::1', '2001:db8::1', '1:2:3:4:5:6:7:8', '1:2:3:4:5:6:7::']) {
        assert.equal(isIP(value), true, value);
    }
});

test('isIP rejects malformed addresses', () => {
    for (const value of ['', '192.168.11', '256.1.1.1', '01.2.3.4', ':::', '1:::2', '1:2:3:4:5:6:7:8:', ':1:2:3:4:5:6:7:8', '1::2::3']) {
        assert.equal(isIP(value), false, value);
    }
});

test('numberError requires an integer unless decimals are allowed', () => {
    assert.equal(numberError(''), 'Required');
    assert.equal(numberError('0'), '');
    assert.equal(numberError('1.5'), 'Invalid number');
    assert.equal(numberError('1.5', true), '');
    assert.equal(numberError('-1', true), 'Invalid number');
});

test('ipError ignores addresses under DHCP', () => {
    assert.equal(ipError('', true), '');
    assert.equal(ipError('', false), 'Required');
    assert.equal(ipError('nope', false), 'Invalid IP format');
});
