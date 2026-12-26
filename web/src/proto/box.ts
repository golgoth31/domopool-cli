import type { BoxConfig, PumpRelay, TimedRelay } from '../types';
import * as pb from './domopool_pb.js';

const pumpTiming: Record<PumpRelay, number> = {
    dyn: pb.Pump_timing.DYNAMIC,
    half: pb.Pump_timing.HALF_DAY,
    full: pb.Pump_timing.FULL_DAY,
};

const relayNames: Record<TimedRelay, number> = {
    filter: pb.Relay_names.FILTER,
    ch: pb.Relay_names.CH,
    ph: pb.Relay_names.PH,
};

const MAX_MINUTES = 300;

// The wire type is uint32: a negative value would wrap to a huge duration.
function toMinutes(value: number): number {
    return Number.isFinite(value) ? Math.min(MAX_MINUTES, Math.max(0, Math.trunc(value))) : 0;
}

export function decodeConfig(bytes: Uint8Array): BoxConfig {
    return pb.Config.deserializeBinary(bytes).toObject();
}

export function encodePump(relay: PumpRelay): Uint8Array {
    const pump = new pb.Pump();
    pump.setTiming(pumpTiming[relay]);
    return pump.serializeBinary();
}

export function encodeRelay(relay: TimedRelay, start: boolean, duration: number): Uint8Array {
    const message = new pb.Relay();
    message.setRelay(relayNames[relay]);
    if (start) {
        message.setState(pb.Relay_states.START);
        message.setDuration(toMinutes(duration));
    } else {
        message.setState(pb.Relay_states.STOP);
        message.setDuration(0);
    }
    return message.serializeBinary();
}
