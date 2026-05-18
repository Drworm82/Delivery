-- Add deliveryCode and deliveryCodeVerified to Order
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryCode" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryCodeVerified" BOOLEAN NOT NULL DEFAULT false;
