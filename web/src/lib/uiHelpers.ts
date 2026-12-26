import type { BoxConfig, PumpRelay, RelayName } from '../types';

export function pumpTimingName(relay: string): 'DYNAMIC' | 'HALF_DAY' | 'FULL_DAY' | null {
    switch (relay) {
        case 'dyn':
            return 'DYNAMIC';
        case 'half':
            return 'HALF_DAY';
        case 'full':
            return 'FULL_DAY';
        default:
            return null;
    }
}

export function isPumpRelay(relay: RelayName): relay is PumpRelay {
    return relay === 'dyn' || relay === 'half' || relay === 'full';
}

export function formatMetric(value: number | undefined): string {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return '—';
    }
    return value.toFixed(2);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatBoxClock(value: string | undefined): { dateLabel: string; timeLabel: string } {
    const match = typeof value === 'string'
        ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
        : null;
    const month = match ? Number(match[2]) : 0;
    const day = match ? Number(match[3]) : 0;

    if (!match || month < 1 || month > 12 || day < 1 || day > 31) {
        return { dateLabel: '—', timeLabel: '--h--' };
    }

    return {
        dateLabel: day + ' ' + MONTHS[month - 1] + ' ' + match[1],
        timeLabel: match[4] + 'h' + match[5],
    };
}

export interface AlarmItem {
    key: string;
    label: string;
    active: boolean;
}

export function alarmItems(alarms: BoxConfig['alarms'] = {}): AlarmItem[] {
    const ads = alarms?.ads1115 || {};
    const mqtt = alarms?.mqtt || {};

    return [
        { key: 'filter', label: 'Filter', active: !!alarms?.filter },
        { key: 'ph', label: 'pH', active: !!alarms?.ph },
        { key: 'ch', label: 'CH', active: !!alarms?.ch },
        { key: 'rtc', label: 'RTC', active: !!alarms?.rtc },
        { key: 'wpLow', label: 'Water pressure low', active: !!alarms?.wpLow },
        { key: 'wpHigh', label: 'Water pressure high', active: !!alarms?.wpHigh },
        { key: 'wpBroken', label: 'Water pressure sensor', active: !!alarms?.wpBroken },
        { key: 'twFrost', label: 'Water frost', active: !!alarms?.twFrost },
        { key: 'twHigh', label: 'Water temperature high', active: !!alarms?.twHigh },
        { key: 'tambFrost', label: 'Ambient frost', active: !!alarms?.tambFrost },
        { key: 'reboot', label: 'Reboot', active: !!alarms?.reboot },
        { key: 'adsNotReady', label: 'ADC not ready', active: !!ads.notReady },
        { key: 'adsNotStarted', label: 'ADC not started', active: !!ads.notStarted },
        { key: 'adsNotConnected', label: 'ADC not connected', active: !!ads.notConnected },
        { key: 'mqttMetrics', label: 'MQTT metrics', active: !!mqtt.metrics },
        { key: 'mqttStates', label: 'MQTT states', active: !!mqtt.states },
        { key: 'mqttAlarms', label: 'MQTT alarms', active: !!mqtt.alarms },
        { key: 'mqttTemps', label: 'MQTT temps', active: !!mqtt.temps },
    ];
}
