import type { BoxConfig, PumpRelay, TimedRelay } from './types';
import { decodeConfig, encodePump, encodeRelay } from './proto/box';

// Above the server's own box timeout, so its error message comes through.
const TIMEOUT_MS = 10000;

async function request(path: string, options?: RequestInit): Promise<Response> {
    const response = await fetch(path, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
        const detail = (await response.text().catch(() => '')) || response.statusText;
        throw new Error('Erreur ' + response.status + ' : ' + detail.slice(0, 200));
    }
    return response;
}

export async function loadConfig(): Promise<BoxConfig> {
    const response = await request('/api/v1/config');
    if (response.headers.get('Content-Type')?.includes('text/html')) {
        throw new Error('Réponse inattendue (HTML) à la place de la configuration');
    }
    const buffer = await response.arrayBuffer();
    return decodeConfig(new Uint8Array(buffer));
}

async function postBinary(path: string, body: Uint8Array): Promise<void> {
    await request(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: body as BodyInit,
    });
}

export function postPump(relay: PumpRelay): Promise<void> {
    return postBinary('/api/v1/pump/time', encodePump(relay));
}

export function postRelay(relay: TimedRelay, start: boolean, duration: number): Promise<void> {
    return postBinary('/api/v1/relay', encodeRelay(relay, start, duration));
}
