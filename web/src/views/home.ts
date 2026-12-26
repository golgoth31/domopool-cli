import { postPump, postRelay } from '../dataprovider';
import { el } from '../dom';
import type { HomeStore } from '../homeStore';
import { formatBoxClock, formatMetric, isPumpRelay, waterPressure } from '../lib/uiHelpers';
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

function message(text: string): HTMLElement {
    return el('section', { className: 'tile span-all' }, [
        el('p', { className: 'status-bad', role: 'alert', text }),
    ]);
}

function commandAlert(store: HomeStore): HTMLElement | null {
    const { commandError } = store.state;
    if (!commandError) {
        return null;
    }
    const alert = message(commandError);
    alert.append(button('Fermer', 'action secondary', () => store.dismiss()));
    return alert;
}

export function renderHome(root: HTMLElement, store: HomeStore): void {
    const { config, error, updatedAt } = store.state;

    if (!config) {
        root.replaceChildren(error ? message(error) : el('section', { className: 'tile span-all' }, [
            el('p', { className: 'tile-label', text: 'Chargement' }),
        ]));
        return;
    }

    const missing = (['metrics', 'sensors', 'states', 'network'] as const).filter((key) => !config[key]);
    if (!config.metrics || !config.sensors || !config.states || !config.network) {
        root.replaceChildren(message('Configuration incomplète reçue de la box : ' + missing.join(', ')));
        return;
    }

    const stale = error
        ? message('Connexion perdue (' + error + '). Dernières données à '
            + (updatedAt?.toLocaleTimeString('fr-FR') ?? '?') + ', état des relais inconnu.')
        : null;
    const focused = root.contains(document.activeElement)
        ? (document.activeElement as HTMLElement).dataset.relay
        : undefined;

    const clock = formatBoxClock(config.metrics.time);
    const wp = waterPressure(config.metrics.wp, config.sensors.wp?.vAccuracy);

    const basin = el('div', { className: 'basin' }, [
        stale,
        commandAlert(store),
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
            el('div', { className: 'relay-grid' }, RELAYS.map((relay) => relayButton(relay, relayState(config, relay), store))),
        ]),
    ]);

    root.replaceChildren(basin);
    if (focused) {
        focusRelay(focused);
    }
}

function focusRelay(relay: string): void {
    document.querySelector<HTMLElement>('[data-relay="' + relay + '"]')?.focus();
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

function relayButton(relay: RelayName, active: boolean, store: HomeStore): HTMLElement {
    const { pending, error } = store.state;
    const look = error ? 'is-unknown' : active ? 'is-run' : 'is-idle';
    // aria-disabled rather than disabled, so the button can keep the focus.
    const node = el('button', {
        type: 'button',
        className: 'relay-key ' + look,
        'data-relay': relay,
        'aria-disabled': error || pending ? 'true' : 'false',
        text: pending === relay ? relay.toUpperCase() + ' …' : relay.toUpperCase(),
    });
    node.addEventListener('click', () => {
        if (store.state.error || store.state.pending) {
            return;
        }
        if (isPumpRelay(relay)) {
            void store.run(relay, relay.toUpperCase(), () => postPump(relay));
            return;
        }
        openRelayDialog(relay, active, store);
    });
    return el('div', {}, [node]);
}

function openRelayDialog(relay: TimedRelay, active: boolean, store: HomeStore): void {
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

    const failure = el('p', { className: 'status-bad', role: 'alert' });
    const apply = button('Appliquer', 'action', () => {
        const label = (start ? 'START ' : 'STOP ') + relay.toUpperCase();
        apply.disabled = true;
        failure.textContent = '';
        // The dialog stays open until the box has answered.
        void store.run(relay, label, () => postRelay(relay, start, duration)).then((ok) => {
            apply.disabled = false;
            if (ok) {
                dialog.close();
                return;
            }
            failure.textContent = store.state.commandError ?? 'Une autre commande est en cours.';
        });
    });

    const dialog = el('dialog', { className: 'dialog', 'aria-labelledby': 'relay-dialog-title' }, [
        el('div', { className: 'dialog-body' }, [
            el('h2', { id: 'relay-dialog-title', text: 'Durée pour ' + relay.toUpperCase() + ' (minutes)' }),
            el('label', { className: 'check-row' }, [state, ' State']),
            el('label', { className: 'field' }, [
                'Duration',
                range,
                number,
            ]),
            failure,
            el('div', { className: 'dialog-actions' }, [
                button('Annuler', 'action secondary', () => dialog.close()),
                apply,
            ]),
        ]),
    ]);
    // Only the backdrop targets the dialog itself: its body covers the rest.
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
    dialog.addEventListener('close', () => {
        dialog.remove();
        focusRelay(relay);
    });
    document.body.append(dialog);
    dialog.showModal();
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
    const node = el('button', { type: 'button', className, text: label });
    node.addEventListener('click', onClick);
    return node;
}
