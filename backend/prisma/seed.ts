import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  "Study",
  "Work",
  "Personal",
  "Health",
  "Family",
  "Finance",
  "Religious",
  "Other",
];

async function main() {
  // userId is null for default categories; Postgres treats NULLs as distinct
  // under a unique constraint, so upsert-by-unique-key won't dedupe reliably.
  // Check existence explicitly instead.
  for (const name of DEFAULT_CATEGORIES) {
    const existing = await prisma.category.findFirst({
      where: { userId: null, name },
    });
    if (!existing) {
      await prisma.category.create({ data: { name, isDefault: true, userId: null } });
    }
  }
  console.log(`Seeded ${DEFAULT_CATEGORIES.length} default categories.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
