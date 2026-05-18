-- AlterTable
ALTER TABLE "Order" ADD COLUMN "deliveryFeeBase"     FLOAT NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "deliveryFeeDistance"  FLOAT NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "deliveryFeeWeight"    FLOAT NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "deliveryDistanceKm"   FLOAT NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "deliveryWeightKg"     FLOAT NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "deliveryFeeTotal"     FLOAT NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "driverCancelReason"   TEXT;
ALTER TABLE "Order" ADD COLUMN "driverCancelledAt"    TIMESTAMP(3);

-- AlterTable
ALTER TABLE "OrderInterest" ADD COLUMN "priorityBoostUntil" TIMESTAMP(3);
ALTER TABLE "OrderInterest" ADD COLUMN "priorityReason"     TEXT;
