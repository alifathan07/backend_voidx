/*
  Warnings:

  - You are about to drop the `GalleryItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Section` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."GalleryItem" DROP CONSTRAINT "GalleryItem_sectionId_fkey";

-- DropTable
DROP TABLE "public"."GalleryItem";

-- DropTable
DROP TABLE "public"."Section";

-- CreateTable
CREATE TABLE "PageContent" (
    "id" SERIAL NOT NULL,
    "page" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "title" TEXT,
    "subtitle" TEXT,
    "text" TEXT,
    "imageUrl" TEXT,
    "extraData" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PageContent_pkey" PRIMARY KEY ("id")
);
