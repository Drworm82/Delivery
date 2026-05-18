-- Add lastActiveAt to User
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastActiveAt" TIMESTAMPTZ;
-- Add driverCancelNotes to Order
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "driverCancelNotes" TEXT;
-- Create AuditLog table
CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "actorUserId" TEXT,
  "actorRole" TEXT,
  "action" TEXT NOT NULL,
  "entityType" TEXT,
  "entityId" TEXT,
  "metadata" JSONB
);
-- Create SupportNote table
CREATE TABLE IF NOT EXISTS "SupportNote" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "orderId" TEXT,
  "storeId" TEXT,
  "authorUserId" TEXT,
  "note" TEXT NOT NULL
);
