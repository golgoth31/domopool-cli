import { postPump, postRelay } from '../dataprovider';
import { el } from '../dom';
import { formatBoxClock, formatMetric, isPumpRelay } from '../lib/uiHelpers';
import type { BoxConfig, RelayName, TimedRelay } from '../types';

const RELAYS: RelayName[] = ['dyn', 'half', 'full', 'filter', 'ch', 'ph'];

function relayState(config: BoxConfig, relay: RelayName): boolean {
    const states = config.states || {};
    switch (relay) {
        case 'dyn':
            return !!states.dynamic;
        case 'half':
            return !!states.halfDay;
        case 'full':
            return !!states.fullDay;
        case 'filter':
            return !!states.filterOn;
        case 'ch':
            return !!states.chOn;
        case 'ph':
            return !!states.phOn;
    }
}

export function renderHome(
    root: HTMLElement,
    config: BoxConfig | null,
    error: string | null,
    onChanged: () => void,
): void {
    if (error && !config) {
        root.replaceChildren(el('section', { className: 'tile span-all' }, [
            el('p', { className: 'status-bad', text: error }),
        ]));
        return;
    }

    if (!config || !config.metrics || !config.sensors || !config.states || !config.network) {
        root.replaceChildren(el('section', { className: 'tile span-all' }, [
            el('p', { className: 'tile-label', text: 'Chargement' }),
        ]));
        return;
    }

    const clock = formatBoxClock(config.metrics.time);
    const accuracy = config.sensors.wp?.vAccuracy ? config.sensors.wp.vAccuracy : 1;
    const wp = (config.metrics.wp ?? 0) / accuracy;

    const basin = el('div', { className: 'basin' }, [
        el('section', { className: 'tile tile-split' }, [
            half('Current Twater', formatMetric(config.metrics.twater) + ' °C'),
            half('Saved Twater', formatMetric(config.metrics.savedTwater) + ' °C'),
        ]),
        metric('Tamb', formatMetric(config.metrics.tamb) + ' °C'),
        metric('Ph', formatMetric(config.metrics.ph)),
        metric('Water Pressure', formatMetric(wp) + ' Bar'),
        el('section', { className: 'tile span-all' }, [
            el('p', { className: 'tile-label', text: 'Infos' }),
            el('div', { className: 'infos-body' }, [
                el('div', { className: 'infos-col' }, [
                    el('p', { className: 'infos-line', text: clock.dateLabel }),
                    el('p', { className: 'infos-line', text: clock.timeLabel }),
                    el('p', { className: 'infos-line', text: config.network.ip || '' }),
                ]),
                el('div', { className: 'infos-col infos-col-end' }, [
                    status('NET', !!config.states.netActive),
                    status('MQTT', !!config.states.mqttConnected),
                    status('TIME', !!config.states.ntp),
                ]),
            ]),
        ]),
        el('section', { className: 'tile span-all' }, [
            el('p', { className: 'tile-label', text: 'Relay' }),
            el('div', { className: 'relay-grid' }, RELAYS.map((relay) => relayButton(relay, relayState(config, relay), onChanged))),
        ]),
    ]);

    root.replaceChildren(basin);
}

function half(label: string, value: string): HTMLElement {
    return el('div', { className: 'tile-half' }, [
        el('p', { className: 'tile-label', text: label }),
        el('p', { className: 'tile-value', text: value }),
    ]);
}

function metric(label: string, value: string): HTMLElement {
    return el('section', { className: 'tile' }, [
        el('p', { className: 'tile-label', text: label }),
        el('p', { className: 'tile-value', text: value }),
    ]);
}

function status(label: string, active: boolean): HTMLElement {
    return el('p', { className: 'infos-line ' + (active ? 'status-ok' : 'status-bad'), text: label });
}

function relayButton(relay: RelayName, active: boolean, onChanged: () => void): HTMLElement {
    const button = el('button', {
        type: 'button',
        className: 'relay-key ' + (active ? 'is-run' : 'is-idle'),
        text: relay.toUpperCase(),
    });
    button.addEventListener('click', () => {
        if (isPumpRelay(relay)) {
            postPump(relay).then(onChanged).catch((error: unknown) => {
                console.log(error);
            });
            return;
        }
        openRelayDialog(relay, active, onChanged);
    });
    return el('div', {}, [button]);
}

function openRelayDialog(relay: TimedRelay, active: boolean, onChanged: () => void): void {
    let start = active;
    let duration = 0;

    const state = el('input', { type: 'checkbox' }) as HTMLInputElement;
    state.checked = start;
    const range = el('input', { type: 'range', min: '0', max: '300', step: '10' }) as HTMLInputElement;
    const number = el('input', { type: 'number', min: '0', max: '300', step: '10' }) as HTMLInputElement;

    const sync = () => {
        range.value = String(duration);
        number.value = String(duration);
        range.disabled = !start;
        number.disabled = !start;
    };
    sync();

    state.addEventListener('change', () => {
        start = state.checked;
        sync();
    });
    range.addEventListener('input', () => {
        duration = Number(range.value);
        sync();
    });
    number.addEventListener('input', () => {
        duration = number.value === '' ? 0 : Number(number.value);
    });
    number.addEventListener('blur', () => {
        if (duration < 0) {
            duration = 0;
        } else if (duration > 300) {
            duration = 300;
        }
        sync();
    });

    const close = () => backdrop.remove();
    const backdrop = el('div', { className: 'dialog-backdrop' }, [
        el('div', { className: 'dialog', role: 'dialog', 'aria-labelledby': 'relay-dialog-title' }, [
            el('h2', { id: 'relay-dialog-title', text: 'Durée pour ' + relay.toUpperCase() + ' (minutes)' }),
            el('label', { className: 'check-row' }, [state, ' State']),
            el('label', { className: 'field' }, [
                'Duration',
                range,
                number,
            ]),
            el('div', { className: 'dialog-actions' }, [
                button('Annuler', 'action secondary', close),
                button('Appliquer', 'action', () => {
                    postRelay(relay, start, duration).then(onChanged).catch((error: unknown) => {
                        console.log(error);
                    });
                    close();
                }),
            ]),
        ]),
    ]);
    backdrop.addEventListener('click', close);
    backdrop.querySelector('.dialog')?.addEventListener('click', (event) => event.stopPropagation());
    document.body.append(backdrop);
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
    const node = el('button', { type: 'button', className, text: label });
    node.addEventListener('click', onClick);
    return node;
}
