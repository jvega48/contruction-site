// Prints the current User row count so setup.mjs can decide whether to
// skip seeding (seed.ts is not idempotent — re-running it against an
// already-seeded DB hits unique constraint errors).
import { prisma } from "../src/lib/prisma.ts";

const count = await prisma.user.count();
console.log(count);
await prisma.$disconnect();
process.exit(0);
