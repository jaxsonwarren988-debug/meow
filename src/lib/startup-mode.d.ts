export function isSafeMode(): boolean;
export function subscribeStartupMode(listener: () => void): () => void;
export function setSafeMode(enabled: boolean): void;
export function getStartupModeServerSnapshot(): boolean;
