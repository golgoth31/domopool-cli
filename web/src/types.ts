export interface TempSensor {
    enabled?: boolean;
    init?: boolean;
    addr?: string;
}

export interface AnalogSensor {
    vAccuracy?: number;
}

export interface BoxConfig {
    network?: {
        dhcp?: boolean;
        ip?: string;
        netmask?: string;
        gateway?: string;
        dns?: string;
    };
    sensors?: {
        twin?: TempSensor;
        twout?: TempSensor;
        tamb?: TempSensor;
        wp?: AnalogSensor;
    };
    global?: {
        lcdBacklightDuration?: number;
        ackDuration?: number;
        ackTone?: number;
        serialOut?: boolean;
        displayStartup?: boolean;
    };
    metrics?: {
        tamb?: number;
        twater?: number;
        savedTwater?: number;
        ph?: number;
        wp?: number;
        time?: string;
    };
    states?: {
        filterOn?: boolean;
        phOn?: boolean;
        chOn?: boolean;
        netActive?: boolean;
        ntp?: boolean;
        mqttConnected?: boolean;
        dynamic?: boolean;
        halfDay?: boolean;
        fullDay?: boolean;
    };
    alarms?: {
        filter?: boolean;
        ph?: boolean;
        ch?: boolean;
        rtc?: boolean;
        wpLow?: boolean;
        wpHigh?: boolean;
        wpBroken?: boolean;
        twFrost?: boolean;
        twHigh?: boolean;
        tambFrost?: boolean;
        reboot?: boolean;
        ads1115?: {
            notReady?: boolean;
            notStarted?: boolean;
            notConnected?: boolean;
        };
        mqtt?: {
            metrics?: boolean;
            states?: boolean;
            alarms?: boolean;
            temps?: boolean;
        };
    };
}

export type RelayName = 'dyn' | 'half' | 'full' | 'filter' | 'ch' | 'ph';
export type PumpRelay = 'dyn' | 'half' | 'full';
export type TimedRelay = 'filter' | 'ch' | 'ph';
