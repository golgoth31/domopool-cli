import { loadConfig } from '../dataprovider';
import { el } from '../dom';
import { alarmItems } from '../lib/uiHelpers';

export function renderAlarms(root: HTMLElement): void {
    root.replaceChildren(el('section', { className: 'tile' }, [
        el('p', { className: 'tile-label', text: 'Chargement' }),
    ]));

    loadConfig()
        .then((config) => {
            // No alarm data is not the same as no alarm.
            if (!config.alarms) {
                throw new Error('État des alarmes indisponible');
            }
            const items = alarmItems(config.alarms);
            const activeCount = items.filter((item) => item.active).length;
            const summary = activeCount === 0
                ? 'Aucune alarme active'
                : activeCount + ' alarme' + (activeCount > 1 ? 's' : '') + ' active' + (activeCount > 1 ? 's' : '');
            root.replaceChildren(el('section', { className: 'tile' }, [
                el('p', { className: 'tile-label', text: 'Alarms' }),
                el('p', { className: 'infos-line alarm-summary', text: summary }),
                el('div', { className: 'alarm-board' }, items.map((item) => (
                    el('span', { className: item.active ? 'alarm-chip is-active' : 'alarm-chip', text: item.label })
                ))),
            ]));
        })
        .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : 'Unable to load alarms';
            root.replaceChildren(el('section', { className: 'tile' }, [
                el('p', { className: 'status-bad', text: message }),
            ]));
        });
}
