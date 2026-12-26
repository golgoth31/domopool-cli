import type { BoxConfig } from '../types';

export class Config {
    static deserializeBinary(bytes: Uint8Array): Config;
    toObject(): BoxConfig;
}

export class Pump {
    setTiming(value: number): void;
    serializeBinary(): Uint8Array;
}

export class Relay {
    setDuration(value: number): void;
    setState(value: number): void;
    setRelay(value: number): void;
    serializeBinary(): Uint8Array;
}

export const Pump_timing: {
    NOTHING: number;
    DYNAMIC: number;
    HALF_DAY: number;
    FULL_DAY: number;
};

export const Relay_states: {
    AUTO: number;
    START: number;
    STOP: number;
};

export const Relay_names: {
    FILTER: number;
    CH: number;
    PH: number;
    ALL: number;
    LIGHT: number;
};
