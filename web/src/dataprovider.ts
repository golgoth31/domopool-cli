import type { BoxConfig, PumpRelay, TimedRelay } from './types';
import { decodeConfig, encodePump, encodeRelay } from './proto/box';

async function request(path: string, options?: RequestInit): Promise<Response> {
    const response = await fetch(path, options);
    if (!response.ok) {
        throw new Error(response.statusText || 'Unable to request domopool box');
    }
    return response;
}

export async function loadConfig(): Promise<BoxConfig> {
    const response = await request('/api/v1/config');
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
