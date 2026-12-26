import type { BoxConfig, RelayName } from './types';

export interface HomeState {
    config: BoxConfig | null;
    // Set while the last load failed: config is then stale.
    error: string | null;
    updatedAt: Date | null;
    commandError: string | null;
    pending: RelayName | null;
}

interface Deps {
    load: () => Promise<BoxConfig>;
    // Gives the box time to apply a command before reading its state back.
    settle: () => Promise<void>;
    onChange: () => void;
}

export function createHomeStore({ load, settle, onChange }: Deps) {
    const state: HomeState = { config: null, error: null, updatedAt: null, commandError: null, pending: null };
    let latest = 0;
    let inFlight = 0;

    const refresh = async (): Promise<void> => {
        const request = ++latest;
        inFlight += 1;
        try {
            const config = await load();
            if (request !== latest) {
                return;
            }
            state.config = config;
            state.error = null;
            state.updatedAt = new Date();
        } catch (error) {
            if (request !== latest) {
                return;
            }
            console.error(error);
            state.error = errorMessage(error);
        } finally {
            inFlight -= 1;
        }
        onChange();
    };

    return {
        state,
        refresh,
        poll: (): Promise<void> => (inFlight > 0 ? Promise.resolve() : refresh()),
        dismiss(): void {
            state.commandError = null;
            onChange();
        },
        async run(relay: RelayName, label: string, send: () => Promise<void>): Promise<boolean> {
            if (state.pending) {
                return false;
            }
            state.pending = relay;
            state.commandError = null;
            onChange();
            try {
                await send();
                await settle();
                await refresh();
                return true;
            } catch (error) {
                console.error(error);
                state.commandError = 'Échec de la commande ' + label + ' : ' + errorMessage(error)
                    + '. État inconnu, vérifiez la box.';
                return false;
            } finally {
                state.pending = null;
                onChange();
            }
        },
    };
}

export type HomeStore = ReturnType<typeof createHomeStore>;

export function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
