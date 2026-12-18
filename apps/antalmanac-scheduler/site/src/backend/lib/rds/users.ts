import { loadSchedules } from '$backend/lib/rds/helpers';
import type { Database, DatabaseOrTransaction } from '$backend/lib/rds/types';
import type { ScheduleSaveState } from '@packages/antalmanac-types';
import { type User, accounts, schedules, userMajors, users } from '@packages/db/src/schema';
import { and, eq, sql } from 'drizzle-orm';

/**
 * User fields that are safe to send to a friend.
 */
type FriendUser = Pick<User, 'id' | 'name' | 'email' | 'avatar'>;

export async function getUserByEmail(db: DatabaseOrTransaction, email: string) {
    return db
        .select()
        .from(users)
        .where(sql`lower(${users.email}) = lower(${email.trim()})`)
        .limit(1)
        .then((res) => res[0] ?? null);
}

/**
 * Retrieves a guest user's publicly-shareable schedule data by their guest username.
 */
export async function getGuestScheduleByUsername(
    db: DatabaseOrTransaction,
    username: string
): Promise<(Pick<User, 'imported'> & { userData: ScheduleSaveState }) | null> {
    const guestUser = await db
        .select({ id: users.id, imported: users.imported, currentScheduleId: users.currentScheduleId })
        .from(accounts)
        .innerJoin(users, eq(accounts.userId, users.id))
        .where(and(eq(accounts.accountType, 'GUEST'), eq(accounts.providerAccountId, username)))
        .limit(1)
        .then((res) => res[0] ?? null);

    if (!guestUser) {
        return null;
    }

    const userId = guestUser.id;

    const userSchedules = await loadSchedules(db, eq(schedules.userId, userId));

    const scheduleIndex = guestUser.currentScheduleId
        ? userSchedules.findIndex((s) => s.id === guestUser.currentScheduleId)
        : userSchedules.length;

    return {
        imported: guestUser.imported,
        userData: {
            schedules: userSchedules,
            scheduleIndex,
        },
    };
}

/**
 * Retrieves a friend's user data, filtered to only schedules they have chosen to share with friends.
 */
export async function getUserFriendDataByUid(
    db: DatabaseOrTransaction,
    userId: string
): Promise<(FriendUser & { userData: ScheduleSaveState }) | null> {
    const friendUser = await db
        .select({ id: users.id, name: users.name, email: users.email, avatar: users.avatar })
        .from(users)
        .where(eq(users.id, userId))
        .then((res) => res[0] ?? null);

    if (!friendUser) {
        return null;
    }

    const sharedScheduleFilter = and(eq(schedules.userId, userId), eq(schedules.sharedWithFriends, true));
    if (sharedScheduleFilter === undefined) {
        throw new Error('Failed to build filter');
    }

    const userSchedules = await loadSchedules(db, sharedScheduleFilter);

    return {
        ...friendUser,
        userData: {
            schedules: userSchedules,
            scheduleIndex: 0,
        },
    };
}

/**
 * Flags the guest user with the given username as imported.
 *
 * @returns true if the user was successfully flagged, false if already flagged or not found.
 */
export async function flagImportedUser(db: Database, username: string) {
    return db.transaction(async (tx) => {
        const row = await tx
            .select({ userId: users.id, imported: users.imported })
            .from(accounts)
            .innerJoin(users, eq(accounts.userId, users.id))
            .where(and(eq(accounts.accountType, 'GUEST'), eq(accounts.providerAccountId, username)))
            .limit(1)
            .then((res) => res[0] ?? null);

        if (!row || row.imported) {
            return false;
        }

        await tx.update(users).set({ imported: true }).where(eq(users.id, row.userId)).execute();
        return true;
    });
}

/**
 * Fetches schedule save state for an authenticated user.
 *
 * Caller must already have validated the session (e.g. TRPC protectedProcedure).
 */
export async function fetchUserDataByUserId(db: DatabaseOrTransaction, userId: string) {
    const user = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .then((res) => res[0] ?? null);

    if (!user) {
        return null;
    }

    const userSchedules = await loadSchedules(db, eq(schedules.userId, userId));

    const scheduleIndex = user.currentScheduleId
        ? userSchedules.findIndex((schedule) => schedule.id === user.currentScheduleId)
        : userSchedules.length;

    return {
        id: user.id,
        userData: {
            schedules: userSchedules,
            scheduleIndex,
        },
    };
}

/**
 * Updates user's majors
 */
export async function setUserMajors(db: DatabaseOrTransaction, userId: string, majors: string[]) {
    await db.transaction(async (tx) => {
        await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
        await tx.delete(userMajors).where(eq(userMajors.userId, userId));

        if (majors.length > 0) {
            await tx
                .insert(userMajors)
                .values([...new Set(majors)].map((majorId) => ({ userId: userId, majorId: majorId })));
        }
    });
}

/**
 * Get user's majors
 */
export async function getUserMajors(db: DatabaseOrTransaction, userId: string) {
    const rows = await db.select().from(userMajors).where(eq(userMajors.userId, userId));

    return rows.map((row) => row.majorId);
}
