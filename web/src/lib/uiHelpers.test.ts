import assert from 'node:assert/strict';
import test from 'node:test';
import { alarmItems, formatBoxClock, formatMetric, pumpTimingName } from './uiHelpers.ts';
import { isIP } from './ip.ts';

test('pumpTimingName maps dashboard pump buttons to protobuf enum names', () => {
    assert.equal(pumpTimingName('dyn'), 'DYNAMIC');
    assert.equal(pumpTimingName('half'), 'HALF_DAY');
    assert.equal(pumpTimingName('full'), 'FULL_DAY');
    assert.equal(pumpTimingName('filter'), null);
});

test('alarmItems lists every alarm flag, including active mqtt temps', () => {
    const items = alarmItems({
        filter: false,
        ph: false,
        ch: false,
        rtc: false,
        wpHigh: false,
        wpLow: true,
        wpBroken: false,
        twFrost: false,
        twHigh: false,
        tambFrost: false,
        reboot: false,
        ads1115: {
            notReady: false,
            notStarted: false,
            notConnected: false,
        },
        mqtt: {
            metrics: false,
            states: false,
            alarms: false,
            temps: true,
        },
    });

    const byKey = Object.fromEntries(items.map((item) => [item.key, item]));
    assert.equal(byKey.wpLow.active, true);
    assert.equal(byKey.mqttTemps.active, true);
    assert.equal(byKey.wpHigh.active, false);
    assert.ok(items.length >= 16);
});

test('formatMetric keeps two decimals and handles missing values', () => {
    assert.equal(formatMetric(7.8), '7.80');
    assert.equal(formatMetric(0), '0.00');
    assert.equal(formatMetric(undefined), '—');
});

test('formatBoxClock keeps the clock written by the box', () => {
    assert.deepEqual(formatBoxClock('2026-12-26T21:40:27Z'), {
        dateLabel: '26 Dec 2026',
        timeLabel: '21h40',
    });
    assert.deepEqual(formatBoxClock('2026-01-05T07:04:00+01:00'), {
        dateLabel: '5 Jan 2026',
        timeLabel: '07h04',
    });
    assert.deepEqual(formatBoxClock(''), {
        dateLabel: '—',
        timeLabel: '--h--',
    });
});

test('isIP accepts box addresses and rejects incomplete values', () => {
    assert.equal(isIP('192.168.11.183'), true);
    assert.equal(isIP('255.255.255.0'), true);
    assert.equal(isIP('2001:db8::1'), true);
    assert.equal(isIP('192.168.11'), false);
    assert.equal(isIP(''), false);
});
