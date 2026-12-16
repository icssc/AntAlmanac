import { toZonedTime } from 'date-fns-tz';

// server and browser may be in different timezones, make sure all times are consistent with PST
export const IRVINE_TIME_ZONE = 'America/Los_Angeles';

export function toIrvineTime(date: Date) {
    return toZonedTime(date, IRVINE_TIME_ZONE);
}
