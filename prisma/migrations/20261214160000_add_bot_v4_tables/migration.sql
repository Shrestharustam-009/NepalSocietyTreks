-- Additive-only migration for KUSHAL'S BOT V4 (BotConfig & BotImportJob)
-- Safe to run on production VPS without touching any existing tables or columns.

CREATE TABLE IF NOT EXISTS "BotConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "geminiApiKeyEnc" TEXT,
    "geminiModel" TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
    "openaiApiKeyEnc" TEXT,
    "openaiModel" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "unsplashKeyEnc" TEXT,
    "pexelsKeyEnc" TEXT,
    "eurExchangeRate" DOUBLE PRECISION NOT NULL DEFAULT 145.0,
    "defaultLanguageMode" TEXT NOT NULL DEFAULT 'translate_to_en',
    "updatedByAdminId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BotConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "BotImportJob" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "sourceKind" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceSizeBytes" INTEGER NOT NULL DEFAULT 0,
    "mode" TEXT NOT NULL DEFAULT 'auto',
    "tone" TEXT NOT NULL DEFAULT 'editorial',
    "customTone" TEXT,
    "languageMode" TEXT NOT NULL DEFAULT 'translate_to_en',
    "duplicatePolicy" TEXT NOT NULL DEFAULT 'update_draft',
    "autoLinkMedia" BOOLEAN NOT NULL DEFAULT true,
    "autoLinkGuides" BOOLEAN NOT NULL DEFAULT true,
    "autoCommit" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "progressPercent" INTEGER NOT NULL DEFAULT 0,
    "currentStep" TEXT NOT NULL DEFAULT 'Queued for extraction',
    "totalSections" INTEGER NOT NULL DEFAULT 0,
    "processedSections" INTEGER NOT NULL DEFAULT 0,
    "embeddedImagesCount" INTEGER NOT NULL DEFAULT 0,
    "outlineSummary" TEXT,
    "skippedSections" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "extractedItems" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "savedResults" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "warnings" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "BotImportJob_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BotImportJob_adminUserId_createdAt_idx" ON "BotImportJob"("adminUserId", "createdAt");
CREATE INDEX IF NOT EXISTS "BotImportJob_status_createdAt_idx" ON "BotImportJob"("status", "createdAt");
