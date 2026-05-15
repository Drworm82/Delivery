-- AlterTable
ALTER TABLE "Order" ADD COLUMN "storeId" TEXT;

-- AlterTable
ALTER TABLE "OrderInterest" ADD COLUMN "storeId" TEXT;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN "storeId" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "storeId" TEXT;
