function isIPv4(value: string): boolean {
    const parts = value.split('.');
    return parts.length === 4 && parts.every((part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255);
}

function isIPv6(value: string): boolean {
    if (!value.includes(':') || value.includes('.')) {
        return false;
    }
    const halves = value.split('::');
    if (halves.length > 2) {
        return false;
    }
    const groups = value.split(':').filter((group) => group.length > 0);
    if (groups.some((group) => !/^[0-9a-fA-F]{1,4}$/.test(group))) {
        return false;
    }
    return halves.length === 2 ? groups.length < 8 : groups.length === 8;
}

export function isIP(value: string): boolean {
    return isIPv4(value) || isIPv6(value);
}
