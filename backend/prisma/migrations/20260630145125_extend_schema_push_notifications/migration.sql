-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#6366f1';

-- AlterTable
ALTER TABLE "PrayerSettings" ADD COLUMN     "autoUpdateEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "maxRetries" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "repeatEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "repeatIntervalMinutes" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "snoozeDuration" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "timeFormat" TEXT NOT NULL DEFAULT '12h',
ADD COLUMN     "vibrationEnabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN     "defaultSnoozeDuration" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "maxRetries" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "notificationSound" TEXT NOT NULL DEFAULT 'default',
ADD COLUMN     "repeatEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "repeatIntervalMinutes" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "retryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "vibrationEnabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskReminderDefaults" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reminderBeforeMinutes" INTEGER NOT NULL DEFAULT 30,
    "repeatEnabled" BOOLEAN NOT NULL DEFAULT false,
    "repeatIntervalMinutes" INTEGER NOT NULL DEFAULT 10,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "snoozeDuration" INTEGER NOT NULL DEFAULT 10,
    "notificationSound" TEXT NOT NULL DEFAULT 'default',
    "vibrationEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskReminderDefaults_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_userId_idx" ON "PushSubscription"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskReminderDefaults_userId_key" ON "TaskReminderDefaults"("userId");

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskReminderDefaults" ADD CONSTRAINT "TaskReminderDefaults_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
