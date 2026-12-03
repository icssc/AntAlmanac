/**
 * Privacy regression tests for the RDS helpers that return another user's data
 * to a caller (a friend, or anyone importing a legacy guest schedule).
 *
 * The bug:
 *   `getUserFriendDataByUid` and `getGuestScheduleByUsername` both spread the
 *   entire `users` row into their response (`...user` / `...row.users`). That
 *   *   row includes `phone`, `email`, `emailVerified`, `currentScheduleId`,
 *   `createdAt`, and `lastUpdated` — none of which the frontend uses, and all
 *   of which are sent to the other user over the wire. (`lastUpdated` is
 *   bumped on every save, so it reveals when the user was last active.)
 *   `getGuest` is additionally a public (unauthenticated) procedure, so this
 *   data is exposed to anyone.
 *
 *   `imported` is intentionally still returned by `getGuestScheduleByUsername`:
 *   the frontend reads it (`Signin.tsx`, `AppStoreActions.ts`) to detect guest
 *   schedules that were already imported into an account.
 *
 *   `email` was removed and added to private fields
 *
 * These tests assert that private columns never appear in the returned object.
 * They fail against the unfixed code and pass once each function selects only
 * the fields it needs.
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';

// loadSchedules does its own DB work; stub it so we only exercise the user-row
// selection in the functions under test.
vi.mock('$backend/lib/rds/helpers', () => ({
    loadSchedules: vi.fn(async () => [
        { id: 'sched-1', index: 0, scheduleName: 'Fall', scheduleNote: '', courses: [], customEvents: [] },
    ]),
}));

import { getGuestScheduleByUsername, getUserFriendDataByUid } from '$backend/lib/rds/users';

/**
 * A full `users` row as stored in the DB, including the sensitive columns.
 * Now includes createdAt and lastUpdated.
 */
const FULL_USER_ROW = {
    id: 'user-123',
    name: 'Alex Chen',
    email: 'alex@uci.edu',
    avatar: 'https://example.com/a.png',
    phone: '+1-949-555-0137',
    emailVerified: true,
    imported: false,
    currentScheduleId: 'sched-1',
    createdAt: new Date('2025-09-14T10:00:00Z'),
    lastUpdated: new Date('2026-11-30T21:31:15Z'),
};

/** Columns that must never be sent to another user. */
const PRIVATE_FIELDS = ['phone', 'emailVerified', 'email', 'currentScheduleId', 'createdAt', 'lastUpdated'] as const;
/**
 * Builds a minimal thenable that mimics the drizzle query builder. Every chain
 * method returns the builder, and awaiting it resolves to `rows`.
 *
 * Crucially, `.select({...})` is modelled: when called with a projection
 * object, awaiting the query returns each row narrowed to just the projected
 * keys — the same column-narrowing real drizzle performs. This is what lets the
 * test tell a `.select()` (leaks every column) apart from a
 * `.select({ id, name, ... })` (safe). `.select()` with no projection returns
 * `joinedRows` if given (drizzle nests an unprojected join's columns per table,
 * e.g. `{ accounts, users }`), otherwise `rows` unchanged.
 */
function fakeDb(rows: Record<string, unknown>[], joinedRows?: Record<string, unknown>[]) {
    let projectionKeys: string[] | null = null;
    const builder: Record<string, unknown> = {};
    builder.select = (projection?: Record<string, unknown>) => {
        projectionKeys = projection ? Object.keys(projection) : null;
        return builder;
    };
    for (const method of ['from', 'where', 'innerJoin', 'limit']) {
        builder[method] = () => builder;
    }
    // eslint-disable-next-line no-thenable -- intentional thenable: fakes the drizzle query builder so the code under test can await/.then() the chain
    builder.then = (resolve: (value: unknown[]) => unknown) => {
        const projected = projectionKeys
            ? rows.map((row) => Object.fromEntries(projectionKeys!.map((k) => [k, row[k]])))
            : (joinedRows ?? rows);
        return Promise.resolve(projected).then(resolve);
    };
    return builder;
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe('getUserFriendDataByUid', () => {
    test('does not leak private user columns to a friend', async () => {
        const result = await getUserFriendDataByUid(fakeDb([FULL_USER_ROW]) as never, 'user-123');

        expect(result).not.toBeNull();
        for (const field of PRIVATE_FIELDS) {
            expect(result).not.toHaveProperty(field);
        }
    });

    test('still returns the fields the frontend needs', async () => {
        const result = await getUserFriendDataByUid(fakeDb([FULL_USER_ROW]) as never, 'user-123');

        expect(result).toMatchObject({ name: 'Alex Chen' });
        expect(result?.userData.schedules).toHaveLength(1);
    });

    test('loads the owner’s schedules', async () => {
        const { loadSchedules } = await import('$backend/lib/rds/helpers');
        await getUserFriendDataByUid(fakeDb([FULL_USER_ROW]) as never, 'user-123');

        expect(loadSchedules).toHaveBeenCalledTimes(1);
    });
});

describe('getGuestScheduleByUsername', () => {
    test('does not leak private user columns via the public endpoint', async () => {
        // A projected select over the account/user join returns a flat row; an
        // unprojected one returns rows nested by table.
        const joinedRow = {
            accounts: { userId: 'user-123', accountType: 'GUEST', providerAccountId: 'alex' },
            users: FULL_USER_ROW,
        };
        const result = await getGuestScheduleByUsername(fakeDb([FULL_USER_ROW], [joinedRow]) as never, 'alex');

        expect(result).not.toBeNull();
        for (const field of PRIVATE_FIELDS) {
            expect(result).not.toHaveProperty(field);
        }
    });
});
