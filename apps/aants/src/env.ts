import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createEnv } from '@t3-oss/env-core';
import { config } from 'dotenv';
import { z } from 'zod';

const DEFAULT_ANTEATER_API_URL = 'https://anteaterapi.com';
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(packageRoot, '.env') });

export const env = createEnv({
    server: {
        DB_URL: z.string().min(1),
        QUEUE_URL: z.string().min(1),
        ANTEATER_API_URL: z.string().url().default(DEFAULT_ANTEATER_API_URL),
        ANTEATER_API_KEY: z.string().min(1),
        STAGE: z.string().min(1),
        NODE_ENV: z.enum(['development', 'production']).optional(),
    },
    runtimeEnv: {
        DB_URL: process.env.DB_URL,
        QUEUE_URL: process.env.QUEUE_URL,
        ANTEATER_API_URL: process.env.ANTEATER_API_URL,
        ANTEATER_API_KEY: process.env.ANTEATER_API_KEY,
        STAGE: process.env.STAGE,
        NODE_ENV: process.env.NODE_ENV,
    },
    emptyStringAsUndefined: true,
});
