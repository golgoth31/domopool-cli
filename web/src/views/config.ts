import { loadConfig } from '../dataprovider';
import { el } from '../dom';
import { isIP } from '../lib/ip';
import type { BoxConfig } from '../types';

const NOTICE = 'The box API can read configuration, but it has no endpoint to save these fields.';

interface GlobalForm {
    lcdBacklightDuration: string;
    ackDuration: string;
    ackTone: string;
    serialOut: boolean;
    displayStartup: boolean;
}

interface NetworkForm {
    dhcp: boolean;
    ip: string;
    netmask: string;
    gateway: string;
    dns: string;
}

export function renderConfig(root: HTMLElement): void {
    root.replaceChildren(el('section', { className: 'tile' }, [
        el('p', { className: 'tile-label', text: 'Chargement' }),
    ]));

    loadConfig()
        .then((config) => showConfig(root, config))
        .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : 'Unable to load configuration';
            root.replaceChildren(el('section', { className: 'tile' }, [
                el('p', { className: 'status-bad', text: message }),
            ]));
        });
}

function showConfig(root: HTMLElement, config: BoxConfig): void {
    const globalValues: GlobalForm = {
        lcdBacklightDuration: String(config.global?.lcdBacklightDuration ?? ''),
        ackDuration: String(config.global?.ackDuration ?? ''),
        ackTone: String(config.global?.ackTone ?? ''),
        serialOut: !!config.global?.serialOut,
        displayStartup: !!config.global?.displayStartup,
    };
    const network: NetworkForm = {
        dhcp: !!config.network?.dhcp,
        ip: config.network?.ip || '',
        netmask: config.network?.netmask || '',
        gateway: config.network?.gateway || '',
        dns: config.network?.dns || '',
    };

    const notice = el('section', { className: 'tile', hidden: true }, [
        el('p', { className: 'notice', text: NOTICE }),
    ]);

    const stack = el('div', { className: 'page-stack' }, [
        notice,
        globalSection(globalValues, () => {
            notice.hidden = false;
        }),
        networkSection(network, () => {
            notice.hidden = false;
        }),
        sensorSection(config),
    ]);
    root.replaceChildren(stack);
}

function globalSection(values: GlobalForm, onSaved: () => void): HTMLElement {
    const errors = {
        lcdBacklightDuration: el('span', { className: 'status-bad' }),
        ackDuration: el('span', { className: 'status-bad' }),
        ackTone: el('span', { className: 'status-bad' }),
    };
    const form = el('form', {}, [
        el('p', { className: 'section-title', text: 'Global values' }),
        el('div', { className: 'form-grid' }, [
            textField('lcdBacklightDuration', values.lcdBacklightDuration, (value) => {
                values.lcdBacklightDuration = value;
            }, errors.lcdBacklightDuration),
            textField('ackDuration', values.ackDuration, (value) => {
                values.ackDuration = value;
            }, errors.ackDuration),
            textField('ackTone', values.ackTone, (value) => {
                values.ackTone = value;
            }, errors.ackTone),
            checkField('Print to Serial', values.serialOut, (checked) => {
                values.serialOut = checked;
            }),
            checkField('Display startup data', values.displayStartup, (checked) => {
                values.displayStartup = checked;
            }),
        ]),
        el('button', { className: 'action', type: 'submit', text: 'Submit' }),
    ]);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const next = {
            lcdBacklightDuration: numberError(values.lcdBacklightDuration),
            ackDuration: numberError(values.ackDuration),
            ackTone: numberError(values.ackTone),
        };
        errors.lcdBacklightDuration.textContent = next.lcdBacklightDuration;
        errors.ackDuration.textContent = next.ackDuration;
        errors.ackTone.textContent = next.ackTone;
        if (Object.values(next).some(Boolean)) {
            return;
        }
        onSaved();
    });
    return el('section', { className: 'tile' }, [form]);
}

function networkSection(values: NetworkForm, onSaved: () => void): HTMLElement {
    const fields = {
        ip: el('input', { type: 'text', value: values.ip }),
        netmask: el('input', { type: 'text', value: values.netmask }),
        gateway: el('input', { type: 'text', value: values.gateway }),
        dns: el('input', { type: 'text', value: values.dns }),
    } as const;
    const errors = {
        ip: el('span', { className: 'status-bad' }),
        netmask: el('span', { className: 'status-bad' }),
        gateway: el('span', { className: 'status-bad' }),
        dns: el('span', { className: 'status-bad' }),
    };
    const dhcp = el('input', { type: 'checkbox' }) as HTMLInputElement;
    dhcp.checked = values.dhcp;

    const syncDhcp = () => {
        values.dhcp = dhcp.checked;
        for (const input of Object.values(fields)) {
            input.disabled = values.dhcp;
        }
    };
    dhcp.addEventListener('change', syncDhcp);

    const labels: Array<[keyof typeof fields, string]> = [
        ['ip', 'IP address'],
        ['netmask', 'Netmask'],
        ['gateway', 'Gateway'],
        ['dns', 'DNS server IP'],
    ];

    const form = el('form', {}, [
        el('p', { className: 'section-title', text: 'Network values' }),
        el('label', { className: 'check-row' }, [dhcp, ' Use DHCP']),
        el('div', { className: 'form-grid' }, labels.map(([key, label]) => {
            fields[key].addEventListener('input', () => {
                values[key] = fields[key].value;
            });
            return el('label', { className: 'field' }, [label, fields[key], errors[key]]);
        })),
        el('button', { className: 'action', type: 'submit', text: 'Submit' }),
    ]);
    syncDhcp();
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const next = {
            ip: ipError(values.ip, values.dhcp),
            netmask: ipError(values.netmask, values.dhcp),
            gateway: ipError(values.gateway, values.dhcp),
            dns: ipError(values.dns, values.dhcp),
        };
        errors.ip.textContent = next.ip;
        errors.netmask.textContent = next.netmask;
        errors.gateway.textContent = next.gateway;
        errors.dns.textContent = next.dns;
        if (Object.values(next).some(Boolean)) {
            return;
        }
        onSaved();
    });
    return el('section', { className: 'tile' }, [form]);
}

function sensorSection(config: BoxConfig): HTMLElement {
    const names = ['twout', 'tamb', 'twin'] as const;
    return el('section', { className: 'tile' }, [
        el('p', { className: 'section-title', text: 'Sensors' }),
        el('div', { className: 'form-grid' }, names.map((name) => {
            const sensor = config.sensors?.[name] || {};
            const enabled = el('input', { type: 'checkbox', disabled: true }) as HTMLInputElement;
            const init = el('input', { type: 'checkbox', disabled: true }) as HTMLInputElement;
            enabled.checked = !!sensor.enabled;
            init.checked = !!sensor.init;
            return el('div', { className: 'sensor-block' }, [
                el('p', { className: 'section-title', text: name + ' Values' }),
                el('label', { className: 'check-row' }, [enabled, ' Enabled']),
                el('label', { className: 'check-row' }, [init, ' Init']),
                el('label', { className: 'field' }, [
                    'Addr',
                    el('input', { type: 'text', value: sensor.addr || '', disabled: true }),
                ]),
            ]);
        })),
    ]);
}

function textField(label: string, value: string, onInput: (value: string) => void, error: HTMLElement): HTMLElement {
    const input = el('input', { type: 'text', value });
    input.addEventListener('input', () => onInput(input.value));
    return el('label', { className: 'field' }, [label, input, error]);
}

function checkField(label: string, checked: boolean, onChange: (checked: boolean) => void): HTMLElement {
    const input = el('input', { type: 'checkbox' }) as HTMLInputElement;
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    return el('label', { className: 'check-row' }, [input, ' ' + label]);
}

function numberError(value: string): string {
    if (value === '') {
        return 'Required';
    }
    if (!/^[0-9]+(\.[0-9]+)?$/.test(value)) {
        return 'Invalid duration';
    }
    return '';
}

function ipError(value: string, dhcp: boolean): string {
    if (dhcp) {
        return '';
    }
    if (!value) {
        return 'Required';
    }
    if (!isIP(value)) {
        return 'Invalid IP format';
    }
    return '';
}
