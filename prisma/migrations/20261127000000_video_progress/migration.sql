-- AlterTable
ALTER TABLE "ModuleProgress" ADD COLUMN     "videoCompleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "watchedSeconds" INTEGER NOT NULL DEFAULT 0;
