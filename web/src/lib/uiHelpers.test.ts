import assert from 'node:assert/strict';
import test from 'node:test';
import type { BoxConfig } from '../types';
import { alarmItems, formatBoxClock, formatMetric, waterPressure } from './uiHelpers';

type Alarms = NonNullable<BoxConfig['alarms']>;

test('alarmItems activates exactly the item matching each flag', () => {
    const flags: Array<[string, Alarms]> = [
        ...(['filter', 'ph', 'ch', 'rtc', 'wpLow', 'wpHigh', 'wpBroken', 'twFrost', 'twHigh', 'tambFrost', 'reboot'] as const)
            .map((key): [string, Alarms] => [key, { [key]: true }]),
        ['adsNotReady', { ads1115: { notReady: true } }],
        ['adsNotStarted', { ads1115: { notStarted: true } }],
        ['adsNotConnected', { ads1115: { notConnected: true } }],
        ['mqttMetrics', { mqtt: { metrics: true } }],
        ['mqttStates', { mqtt: { states: true } }],
        ['mqttAlarms', { mqtt: { alarms: true } }],
        ['mqttTemps', { mqtt: { temps: true } }],
    ];
    assert.equal(alarmItems({}).length, flags.length);
    for (const [key, alarms] of flags) {
        assert.deepEqual(alarmItems(alarms).filter((item) => item.active).map((item) => item.key), [key]);
    }
});

test('formatMetric keeps two decimals and handles missing values', () => {
    assert.equal(formatMetric(7.8), '7.80');
    assert.equal(formatMetric(0), '0.00');
    assert.equal(formatMetric(undefined), '—');
});

test('waterPressure is unknown without a sensor accuracy', () => {
    assert.equal(waterPressure(150, 100), 1.5);
    assert.equal(waterPressure(150, 0), undefined);
    assert.equal(waterPressure(150, undefined), undefined);
});

test('formatBoxClock keeps the clock written by the box', () => {
    assert.deepEqual(formatBoxClock('2026-12-26T21:40:27Z'), { dateLabel: '26 Dec 2026', timeLabel: '21h40' });
    assert.deepEqual(formatBoxClock('2026-01-05T07:04:00+01:00'), { dateLabel: '5 Jan 2026', timeLabel: '07h04' });
    assert.deepEqual(formatBoxClock(''), { dateLabel: '—', timeLabel: '--h--' });
});
