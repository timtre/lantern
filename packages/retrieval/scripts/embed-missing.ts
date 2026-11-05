import { prisma } from "@lantern/db";
import { embedMissingChunks } from "../src/embed";

const count = await embedMissingChunks();
console.log(`Embedded ${count} chunks.`);
// Close the DB pool, or the script never exits.
await prisma.$disconnect();
