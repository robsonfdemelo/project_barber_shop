ALTER TABLE "Booking"
  ALTER COLUMN "userId" DROP NOT NULL,
  ADD COLUMN "guestName" TEXT,
  ADD COLUMN "guestPhone" TEXT,
  ADD COLUMN "guestHash" TEXT;

CREATE INDEX "Booking_guestHash_date_idx" ON "Booking"("guestHash", "date");
CREATE INDEX "Booking_date_idx" ON "Booking"("date");
