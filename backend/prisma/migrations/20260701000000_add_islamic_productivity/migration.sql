-- CreateEnum
CREATE TYPE "HabitFrequency" AS ENUM ('daily', 'weekly', 'monthly');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('active', 'completed', 'paused', 'cancelled');

-- CreateEnum
CREATE TYPE "GoalCategory" AS ENUM ('islamic', 'productivity', 'health', 'education', 'personal', 'other');

-- AlterTable: User — add avatarUrl, isPremium, premiumExpiresAt
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "isPremium" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "premiumExpiresAt" TIMESTAMP(3);

-- AlterTable: Task — add tags, recurring fields
ALTER TABLE "Task"
  ADD COLUMN IF NOT EXISTS "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "isRecurring" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "recurrenceRule" TEXT,
  ADD COLUMN IF NOT EXISTS "recurrenceEnd" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "parentTaskId" TEXT;

-- AlterTable: Category — add icon field
ALTER TABLE "Category"
  ADD COLUMN IF NOT EXISTS "icon" TEXT;

-- AlterTable: PrayerSettings — add azan fields
ALTER TABLE "PrayerSettings"
  ADD COLUMN IF NOT EXISTS "azanEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "azanVoice" TEXT NOT NULL DEFAULT 'default';

-- AddForeignKey for parentTask self-reference
ALTER TABLE "Task"
  ADD CONSTRAINT "Task_parentTaskId_fkey"
  FOREIGN KEY ("parentTaskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: PrayerLog
CREATE TABLE "PrayerLog" (
    "id"         TEXT NOT NULL,
    "userId"     TEXT NOT NULL,
    "prayerName" TEXT NOT NULL,
    "date"       TEXT NOT NULL,
    "prayedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isOnTime"   BOOLEAN NOT NULL DEFAULT true,
    "notes"      TEXT,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrayerLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PrayerLog_userId_prayerName_date_key" ON "PrayerLog"("userId", "prayerName", "date");
CREATE INDEX "PrayerLog_userId_date_idx" ON "PrayerLog"("userId", "date");

ALTER TABLE "PrayerLog"
  ADD CONSTRAINT "PrayerLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: Habit
CREATE TABLE "Habit" (
    "id"          TEXT NOT NULL,
    "userId"      TEXT NOT NULL,
    "title"       TEXT NOT NULL,
    "description" TEXT,
    "icon"        TEXT NOT NULL DEFAULT '⭐',
    "color"       TEXT NOT NULL DEFAULT '#516E30',
    "frequency"   "HabitFrequency" NOT NULL DEFAULT 'daily',
    "targetCount" INTEGER NOT NULL DEFAULT 1,
    "unit"        TEXT,
    "isActive"    BOOLEAN NOT NULL DEFAULT true,
    "order"       INTEGER NOT NULL DEFAULT 0,
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Habit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Habit_userId_isActive_idx" ON "Habit"("userId", "isActive");

ALTER TABLE "Habit"
  ADD CONSTRAINT "Habit_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: HabitEntry
CREATE TABLE "HabitEntry" (
    "id"        TEXT NOT NULL,
    "habitId"   TEXT NOT NULL,
    "userId"    TEXT NOT NULL,
    "date"      TEXT NOT NULL,
    "count"     INTEGER NOT NULL DEFAULT 1,
    "note"      TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HabitEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HabitEntry_habitId_date_key" ON "HabitEntry"("habitId", "date");
CREATE INDEX "HabitEntry_userId_date_idx" ON "HabitEntry"("userId", "date");

ALTER TABLE "HabitEntry"
  ADD CONSTRAINT "HabitEntry_habitId_fkey"
  FOREIGN KEY ("habitId") REFERENCES "Habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HabitEntry"
  ADD CONSTRAINT "HabitEntry_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: QuranLog
CREATE TABLE "QuranLog" (
    "id"        TEXT NOT NULL,
    "userId"    TEXT NOT NULL,
    "date"      TEXT NOT NULL,
    "pages"     INTEGER NOT NULL DEFAULT 0,
    "juz"       INTEGER,
    "surah"     INTEGER,
    "ayah"      INTEGER,
    "notes"     TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuranLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "QuranLog_userId_date_key" ON "QuranLog"("userId", "date");
CREATE INDEX "QuranLog_userId_date_idx" ON "QuranLog"("userId", "date");

ALTER TABLE "QuranLog"
  ADD CONSTRAINT "QuranLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: DhikrSession
CREATE TABLE "DhikrSession" (
    "id"         TEXT NOT NULL,
    "userId"     TEXT NOT NULL,
    "dhikrType"  TEXT NOT NULL,
    "customText" TEXT,
    "count"      INTEGER NOT NULL DEFAULT 0,
    "target"     INTEGER NOT NULL DEFAULT 33,
    "date"       TEXT NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DhikrSession_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DhikrSession_userId_date_idx" ON "DhikrSession"("userId", "date");

ALTER TABLE "DhikrSession"
  ADD CONSTRAINT "DhikrSession_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: Goal
CREATE TABLE "Goal" (
    "id"           TEXT NOT NULL,
    "userId"       TEXT NOT NULL,
    "title"        TEXT NOT NULL,
    "description"  TEXT,
    "category"     "GoalCategory" NOT NULL DEFAULT 'personal',
    "targetDate"   TIMESTAMP(3),
    "targetValue"  INTEGER,
    "currentValue" INTEGER NOT NULL DEFAULT 0,
    "unit"         TEXT,
    "status"       "GoalStatus" NOT NULL DEFAULT 'active',
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Goal_userId_status_idx" ON "Goal"("userId", "status");

ALTER TABLE "Goal"
  ADD CONSTRAINT "Goal_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
