import { create, fromBinary, toBinary } from '@bufbuild/protobuf';
import type { BoxConfig, PumpRelay, TimedRelay } from '../types';
import {
    ConfigSchema,
    Pump_timing,
    PumpSchema,
    Relay_names,
    Relay_states,
    RelaySchema,
} from '@golgoth31/domopool-proto/typescript';

const pumpTiming: Record<PumpRelay, Pump_timing> = {
    dyn: Pump_timing.dynamic,
    half: Pump_timing.half_day,
    full: Pump_timing.full_day,
};

const relayNames: Record<TimedRelay, Relay_names> = {
    filter: Relay_names.filter,
    ch: Relay_names.ch,
    ph: Relay_names.ph,
};

const MAX_MINUTES = 300;

// The wire type is uint32: a negative value would wrap to a huge duration.
function toMinutes(value: number): number {
    return Number.isFinite(value) ? Math.min(MAX_MINUTES, Math.max(0, Math.trunc(value))) : 0;
}

export function decodeConfig(bytes: Uint8Array): BoxConfig {
    return fromBinary(ConfigSchema, bytes);
}

export function encodePump(relay: PumpRelay): Uint8Array {
    return toBinary(PumpSchema, create(PumpSchema, { timing: pumpTiming[relay] }));
}

export function encodeRelay(relay: TimedRelay, start: boolean, duration: number): Uint8Array {
    return toBinary(
        RelaySchema,
        create(RelaySchema, {
            relay: relayNames[relay],
            state: start ? Relay_states.start : Relay_states.stop,
            duration: start ? toMinutes(duration) : 0,
        }),
    );
}
