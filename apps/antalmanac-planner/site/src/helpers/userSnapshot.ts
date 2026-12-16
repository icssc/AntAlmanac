// Copies of a logged-in user's server data (selected majors/minors), shown until the server responds. Each user has
// their own entry, and the server copy always replaces it once it arrives.
const keyPrefix = 'planner-user-snapshot-v1:';

const storageKey = (name: string, userKey: string) => `${keyPrefix}${name}:${userKey}`;

const isListOfObjects = (value: unknown) =>
    Array.isArray(value) && value.every((item) => typeof item === 'object' && item !== null);

/** The user's snapshot, or null if there is none or any of `listFields` isn't a list of objects (e.g. corrupt) */
export function readUserSnapshot<T extends object>(name: string, userKey: string, listFields: (keyof T)[]): T | null {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey(name, userKey)) ?? 'null');
        const data = stored?.userKey === userKey ? stored.data : null;
        if (data && listFields.every((field) => isListOfObjects(data[field]))) return data as T;
    } catch {
        // Unavailable or corrupt storage just means no snapshot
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
