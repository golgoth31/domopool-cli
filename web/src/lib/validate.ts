import { isIP } from './ip';

export function numberError(value: string, allowDecimals = false): string {
    if (value === '') {
        return 'Required';
    }
    const pattern = allowDecimals ? /^\d+(\.\d+)?$/ : /^\d+$/;
    return pattern.test(value) ? '' : 'Invalid number';
}

export function ipError(value: string, dhcp: boolean): string {
    if (dhcp) {
        return '';
    }
    if (!value) {
        return 'Required';
    }
    return isIP(value) ? '' : 'Invalid IP format';
}
