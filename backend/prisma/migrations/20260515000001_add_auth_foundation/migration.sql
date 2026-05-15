-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'STORE_ADMIN', 'DRIVER');

-- Add password column
ALTER TABLE "User" ADD COLUMN "password" TEXT;

-- Add storeId column
ALTER TABLE "User" ADD COLUMN "storeId" TEXT;

-- Add updatedAt column  
ALTER TABLE "User" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Convert role column to enum type
ALTER TABLE "User" ALTER COLUMN "role" TYPE "UserRole" USING 'STORE_ADMIN'::"UserRole";

-- Make password NOT NULL (table is empty, safe)
ALTER TABLE "User" ALTER COLUMN "password" SET NOT NULL;

-- Drop default on updatedAt
ALTER TABLE "User" ALTER COLUMN "updatedAt" DROP DEFAULT;
