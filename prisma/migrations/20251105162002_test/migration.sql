/*
  Warnings:

  - You are about to drop the column `name` on the `Page` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[title]` on the table `Page` will be added. If there are existing duplicate values, this will fail.
  - Made the column `title` on table `Page` required. This step will fail if there are existing NULL values in that column.

*/
-- DropIndex
DROP INDEX "public"."Page_name_key";

-- AlterTable
ALTER TABLE "Page" DROP COLUMN "name",
ALTER COLUMN "title" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Page_title_key" ON "Page"("title");
