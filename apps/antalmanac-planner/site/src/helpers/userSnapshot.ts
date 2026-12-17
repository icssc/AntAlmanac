// Per-user copies of server data (selected majors/minors), shown until the server responds
const keyPrefix = 'planner-user-snapshot-v1:';

const storageKey = (name: string, userKey: string) => `${keyPrefix}${name}:${userKey}`;

const isListOfObjects = (value: unknown) =>
    Array.isArray(value) && value.every((item) => typeof item === 'object' && item !== null);

/** Null if there is no snapshot or any of `listFields` isn't a list of objects */
export function readUserSnapshot<T extends object>(name: string, userKey: string, listFields: (keyof T)[]): T | null {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey(name, userKey)) ?? 'null');
        const data = stored?.userKey === userKey ? stored.data : null;
        if (data && listFields.every((field) => isListOfObjects(data[field]))) return data as T;
    } catch {
        // Ignore unavailable or corrupt storage
    }
    return null;
}

export function writeUserSnapshot<T extends object>(name: string, userKey: string, data: T) {
    try {
        localStorage.setItem(storageKey(name, userKey), JSON.stringify({ userKey, data }));
    } catch {
        // Storage may be full or disabled
    }
}
