/*
  Warnings:

  - A unique constraint covering the columns `[mobileNumber]` on the table `Librarian` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Librarian_mobileNumber_key" ON "Librarian"("mobileNumber");
