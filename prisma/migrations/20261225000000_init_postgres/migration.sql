-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "VehicleClass" AS ENUM ('SUV_4X4', 'MOTORBIKE');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('MODERATE', 'CHALLENGING', 'STRENUOUS', 'EXTREME');

-- CreateEnum
CREATE TYPE "ExpeditionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "DepartureStatus" AS ENUM ('DRAFT', 'OPEN', 'FULL', 'CLOSED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('REQUESTED', 'PENDING_PAYMENT', 'DEPOSIT_PAID', 'PAID', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "ExperienceLevel" AS ENUM ('NONE', 'SOME', 'EXPERIENCED', 'ADVANCED');

-- CreateEnum
CREATE TYPE "EnquiryKind" AS ENUM ('GENERAL', 'WAITLIST', 'CUSTOM_PRIVATE', 'BOOKING_REQUEST');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('OPEN', 'CONTACTED', 'CONVERTED', 'CLOSED', 'QUOTED');

-- CreateEnum
CREATE TYPE "MediaAssetType" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('OPS_ADMIN', 'EXPEDITION_LEAD', 'GUIDE', 'FINANCE', 'VIEWER');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('BOOKING_CREATED', 'BOOKING_CANCELLED', 'DEPARTURE_STATUS_CHANGED', 'ENQUIRY_CREATED', 'EXPEDITION_SAVED', 'DEPARTURE_CREATED', 'ENQUIRY_UPDATED', 'MEDIA_UPLOADED', 'MEDIA_DELETED', 'HERO_SLIDE_SAVED', 'HERO_SLIDE_DELETED', 'HERO_SLIDES_REORDERED', 'GALLERY_ITEM_ADDED', 'GALLERY_ITEM_DELETED', 'GALLERY_ITEMS_REORDERED', 'BLOG_POST_SAVED', 'BLOG_POST_DELETED', 'BLOG_CATEGORY_SAVED', 'BLOG_CATEGORY_DELETED', 'BLOG_COMMENT_MODERATED', 'BLOG_COMMENT_DELETED');

-- CreateEnum
CREATE TYPE "BlogPostStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "BlogCommentStatus" AS ENUM ('PENDING', 'APPROVED', 'SPAM');

-- CreateTable
CREATE TABLE "Region" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Region_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CancellationPolicy" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CancellationPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expedition" (
    "id" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "vehicleClass" "VehicleClass" NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "maxAltitudeMeters" INTEGER NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "seasonLabel" VARCHAR(120) NOT NULL,
    "seasonStartMonth" INTEGER,
    "seasonEndMonth" INTEGER,
    "summary" TEXT NOT NULL,
    "inclusions" TEXT NOT NULL,
    "exclusions" TEXT NOT NULL,
    "permitNotes" TEXT,
    "supportVehicleIncluded" BOOLEAN NOT NULL DEFAULT true,
    "heroImageUrl" VARCHAR(500),
    "heroImageAlt" VARCHAR(240),
    "metaTitle" VARCHAR(180),
    "metaDescription" VARCHAR(320),
    "focusKeywords" VARCHAR(255),
    "robotsIndex" BOOLEAN NOT NULL DEFAULT true,
    "robotsFollow" BOOLEAN NOT NULL DEFAULT true,
    "ogTitle" VARCHAR(180),
    "ogDescription" VARCHAR(320),
    "ogImageUrl" VARCHAR(500),
    "ogImageAlt" VARCHAR(240),
    "routeStartName" VARCHAR(180),
    "routeStartLatitude" DECIMAL(9,6),
    "routeStartLongitude" DECIMAL(9,6),
    "routeStartAltitudeMeters" INTEGER,
    "status" "ExpeditionStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expedition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpeditionImage" (
    "id" TEXT NOT NULL,
    "expeditionId" TEXT NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "alt" VARCHAR(240) NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "ExpeditionImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItineraryDay" (
    "id" TEXT NOT NULL,
    "expeditionId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "body" TEXT NOT NULL,
    "sleepStop" VARCHAR(180) NOT NULL,
    "sleepAltitudeMeters" INTEGER NOT NULL,
    "movingHours" DECIMAL(4,1) NOT NULL,
    "campLatitude" DECIMAL(9,6),
    "campLongitude" DECIMAL(9,6),
    "highPointName" VARCHAR(180),
    "highPointAltitudeMeters" INTEGER,

    CONSTRAINT "ItineraryDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Departure" (
    "id" TEXT NOT NULL,
    "expeditionId" TEXT NOT NULL,
    "cancellationPolicyId" TEXT,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "meetingPoint" VARCHAR(255) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "seatsRemaining" INTEGER NOT NULL,
    "pillionConsumesSlot" BOOLEAN NOT NULL DEFAULT false,
    "pricePaisa" INTEGER NOT NULL,
    "depositPaisa" INTEGER NOT NULL,
    "status" "DepartureStatus" NOT NULL DEFAULT 'DRAFT',
    "policySnapshot" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Departure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "departureId" TEXT NOT NULL,
    "reference" VARCHAR(32) NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'REQUESTED',
    "partySize" INTEGER NOT NULL,
    "unitsHeld" INTEGER NOT NULL,
    "amountDuePaisa" INTEGER NOT NULL,
    "depositDuePaisa" INTEGER NOT NULL,
    "amountPaidPaisa" INTEGER NOT NULL DEFAULT 0,
    "policyAcknowledgedAt" TIMESTAMP(3) NOT NULL,
    "policySnapshot" TEXT NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "cancelledByStaffId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Traveler" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "isLead" BOOLEAN NOT NULL DEFAULT false,
    "isPillion" BOOLEAN NOT NULL DEFAULT false,
    "fullName" VARCHAR(160) NOT NULL,
    "email" VARCHAR(191) NOT NULL,
    "phone" VARCHAR(32) NOT NULL,
    "emergencyName" VARCHAR(160) NOT NULL,
    "emergencyPhone" VARCHAR(32) NOT NULL,
    "experienceLevel" "ExperienceLevel" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Traveler_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicalDeclaration" (
    "id" TEXT NOT NULL,
    "travelerId" TEXT NOT NULL,
    "declarationText" TEXT NOT NULL,
    "fitnessAcknowledged" BOOLEAN NOT NULL,
    "acknowledgedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MedicalDeclaration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "kind" "EnquiryKind" NOT NULL,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'OPEN',
    "expeditionId" TEXT,
    "departureId" TEXT,
    "vehicleClass" "VehicleClass",
    "name" VARCHAR(160) NOT NULL,
    "email" VARCHAR(191) NOT NULL,
    "phone" VARCHAR(32) NOT NULL,
    "preferredMonth" VARCHAR(7),
    "partySize" INTEGER,
    "message" TEXT NOT NULL,
    "internalNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnquiryNote" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "authorStaffId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnquiryNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffUser" (
    "id" TEXT NOT NULL,
    "email" VARCHAR(191) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "role" "StaffRole" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "passwordHash" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "assetType" "MediaAssetType" NOT NULL DEFAULT 'IMAGE',
    "filename" VARCHAR(255) NOT NULL,
    "originalName" VARCHAR(255) NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "mimeType" VARCHAR(64) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "durationSeconds" INTEGER,
    "altText" VARCHAR(240),
    "uploadedByStaffId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HeroSlide" (
    "id" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "kicker" VARCHAR(120) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "body" TEXT NOT NULL,
    "primaryLabel" VARCHAR(80) NOT NULL,
    "primaryHref" VARCHAR(500) NOT NULL,
    "secondaryLabel" VARCHAR(80),
    "secondaryHref" VARCHAR(500),
    "imageUrl" VARCHAR(500) NOT NULL,
    "imageAlt" VARCHAR(240) NOT NULL,
    "videoUrl" VARCHAR(500),
    "mediaAssetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HeroSlide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GalleryItem" (
    "id" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "caption" VARCHAR(300),
    "category" VARCHAR(80),
    "mediaAssetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GalleryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlogCategory" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlogCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlogTag" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlogTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlogPost" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "excerpt" VARCHAR(400) NOT NULL,
    "body" TEXT NOT NULL,
    "status" "BlogPostStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "readingMinutes" INTEGER NOT NULL DEFAULT 1,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "commentsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "featuredImageUrl" VARCHAR(500),
    "featuredImageAlt" VARCHAR(240),
    "featuredMediaId" TEXT,
    "categoryId" TEXT,
    "authorStaffId" TEXT NOT NULL,
    "metaTitle" VARCHAR(70),
    "metaDescription" VARCHAR(170),
    "robotsIndex" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlogPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlogPostTag" (
    "postId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "BlogPostTag_pkey" PRIMARY KEY ("postId","tagId")
);

-- CreateTable
CREATE TABLE "BlogComment" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorName" VARCHAR(80) NOT NULL,
    "authorEmail" VARCHAR(191) NOT NULL,
    "body" TEXT NOT NULL,
    "status" "BlogCommentStatus" NOT NULL DEFAULT 'PENDING',
    "ipHash" VARCHAR(64),
    "userAgent" VARCHAR(255),
    "moderatedByStaffId" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlogComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorStaffId" TEXT,
    "action" "AuditAction" NOT NULL,
    "entityType" VARCHAR(64) NOT NULL,
    "entityId" VARCHAR(64) NOT NULL,
    "reason" VARCHAR(500) NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Region_slug_key" ON "Region"("slug");

-- CreateIndex
CREATE INDEX "Region_name_idx" ON "Region"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Expedition_slug_key" ON "Expedition"("slug");

-- CreateIndex
CREATE INDEX "Expedition_regionId_status_idx" ON "Expedition"("regionId", "status");

-- CreateIndex
CREATE INDEX "Expedition_vehicleClass_status_idx" ON "Expedition"("vehicleClass", "status");

-- CreateIndex
CREATE INDEX "Expedition_status_title_idx" ON "Expedition"("status", "title");

-- CreateIndex
CREATE INDEX "ExpeditionImage_expeditionId_sortOrder_idx" ON "ExpeditionImage"("expeditionId", "sortOrder");

-- CreateIndex
CREATE INDEX "ItineraryDay_expeditionId_idx" ON "ItineraryDay"("expeditionId");

-- CreateIndex
CREATE UNIQUE INDEX "ItineraryDay_expeditionId_dayNumber_key" ON "ItineraryDay"("expeditionId", "dayNumber");

-- CreateIndex
CREATE INDEX "Departure_expeditionId_startDate_idx" ON "Departure"("expeditionId", "startDate");

-- CreateIndex
CREATE INDEX "Departure_expeditionId_status_startDate_idx" ON "Departure"("expeditionId", "status", "startDate");

-- CreateIndex
CREATE INDEX "Departure_status_startDate_idx" ON "Departure"("status", "startDate");

-- CreateIndex
CREATE INDEX "Departure_cancellationPolicyId_idx" ON "Departure"("cancellationPolicyId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_reference_key" ON "Booking"("reference");

-- CreateIndex
CREATE INDEX "Booking_departureId_status_idx" ON "Booking"("departureId", "status");

-- CreateIndex
CREATE INDEX "Booking_status_createdAt_idx" ON "Booking"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Booking_cancelledByStaffId_idx" ON "Booking"("cancelledByStaffId");

-- CreateIndex
CREATE INDEX "Traveler_bookingId_isLead_idx" ON "Traveler"("bookingId", "isLead");

-- CreateIndex
CREATE INDEX "Traveler_email_idx" ON "Traveler"("email");

-- CreateIndex
CREATE UNIQUE INDEX "MedicalDeclaration_travelerId_key" ON "MedicalDeclaration"("travelerId");

-- CreateIndex
CREATE INDEX "Enquiry_kind_status_createdAt_idx" ON "Enquiry"("kind", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_status_createdAt_idx" ON "Enquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_expeditionId_idx" ON "Enquiry"("expeditionId");

-- CreateIndex
CREATE INDEX "Enquiry_departureId_idx" ON "Enquiry"("departureId");

-- CreateIndex
CREATE INDEX "Enquiry_email_idx" ON "Enquiry"("email");

-- CreateIndex
CREATE INDEX "EnquiryNote_enquiryId_createdAt_idx" ON "EnquiryNote"("enquiryId", "createdAt");

-- CreateIndex
CREATE INDEX "EnquiryNote_authorStaffId_idx" ON "EnquiryNote"("authorStaffId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffUser_email_key" ON "StaffUser"("email");

-- CreateIndex
CREATE INDEX "StaffUser_role_isActive_idx" ON "StaffUser"("role", "isActive");

-- CreateIndex
CREATE INDEX "MediaAsset_uploadedByStaffId_idx" ON "MediaAsset"("uploadedByStaffId");

-- CreateIndex
CREATE INDEX "MediaAsset_assetType_createdAt_idx" ON "MediaAsset"("assetType", "createdAt");

-- CreateIndex
CREATE INDEX "MediaAsset_createdAt_idx" ON "MediaAsset"("createdAt");

-- CreateIndex
CREATE INDEX "HeroSlide_active_sortOrder_idx" ON "HeroSlide"("active", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "GalleryItem_mediaAssetId_key" ON "GalleryItem"("mediaAssetId");

-- CreateIndex
CREATE INDEX "GalleryItem_active_sortOrder_idx" ON "GalleryItem"("active", "sortOrder");

-- CreateIndex
CREATE INDEX "GalleryItem_category_idx" ON "GalleryItem"("category");

-- CreateIndex
CREATE UNIQUE INDEX "BlogCategory_name_key" ON "BlogCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "BlogCategory_slug_key" ON "BlogCategory"("slug");

-- CreateIndex
CREATE INDEX "BlogCategory_sortOrder_idx" ON "BlogCategory"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "BlogTag_name_key" ON "BlogTag"("name");

-- CreateIndex
CREATE UNIQUE INDEX "BlogTag_slug_key" ON "BlogTag"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "BlogPost_slug_key" ON "BlogPost"("slug");

-- CreateIndex
CREATE INDEX "BlogPost_status_publishedAt_idx" ON "BlogPost"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "BlogPost_categoryId_status_publishedAt_idx" ON "BlogPost"("categoryId", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "BlogPost_featured_status_publishedAt_idx" ON "BlogPost"("featured", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "BlogPost_authorStaffId_idx" ON "BlogPost"("authorStaffId");

-- CreateIndex
CREATE INDEX "BlogPost_featuredMediaId_idx" ON "BlogPost"("featuredMediaId");

-- CreateIndex
CREATE INDEX "BlogPostTag_tagId_idx" ON "BlogPostTag"("tagId");

-- CreateIndex
CREATE INDEX "BlogComment_postId_status_createdAt_idx" ON "BlogComment"("postId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "BlogComment_status_createdAt_idx" ON "BlogComment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BlogComment_ipHash_createdAt_idx" ON "BlogComment"("ipHash", "createdAt");

-- CreateIndex
CREATE INDEX "BlogComment_moderatedByStaffId_idx" ON "BlogComment"("moderatedByStaffId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_actorStaffId_createdAt_idx" ON "AuditLog"("actorStaffId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- AddForeignKey
ALTER TABLE "Expedition" ADD CONSTRAINT "Expedition_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpeditionImage" ADD CONSTRAINT "ExpeditionImage_expeditionId_fkey" FOREIGN KEY ("expeditionId") REFERENCES "Expedition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItineraryDay" ADD CONSTRAINT "ItineraryDay_expeditionId_fkey" FOREIGN KEY ("expeditionId") REFERENCES "Expedition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Departure" ADD CONSTRAINT "Departure_expeditionId_fkey" FOREIGN KEY ("expeditionId") REFERENCES "Expedition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Departure" ADD CONSTRAINT "Departure_cancellationPolicyId_fkey" FOREIGN KEY ("cancellationPolicyId") REFERENCES "CancellationPolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_departureId_fkey" FOREIGN KEY ("departureId") REFERENCES "Departure"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_cancelledByStaffId_fkey" FOREIGN KEY ("cancelledByStaffId") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Traveler" ADD CONSTRAINT "Traveler_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalDeclaration" ADD CONSTRAINT "MedicalDeclaration_travelerId_fkey" FOREIGN KEY ("travelerId") REFERENCES "Traveler"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_expeditionId_fkey" FOREIGN KEY ("expeditionId") REFERENCES "Expedition"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_departureId_fkey" FOREIGN KEY ("departureId") REFERENCES "Departure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryNote" ADD CONSTRAINT "EnquiryNote_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryNote" ADD CONSTRAINT "EnquiryNote_authorStaffId_fkey" FOREIGN KEY ("authorStaffId") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_uploadedByStaffId_fkey" FOREIGN KEY ("uploadedByStaffId") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HeroSlide" ADD CONSTRAINT "HeroSlide_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_featuredMediaId_fkey" FOREIGN KEY ("featuredMediaId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "BlogCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_authorStaffId_fkey" FOREIGN KEY ("authorStaffId") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPostTag" ADD CONSTRAINT "BlogPostTag_postId_fkey" FOREIGN KEY ("postId") REFERENCES "BlogPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPostTag" ADD CONSTRAINT "BlogPostTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "BlogTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogComment" ADD CONSTRAINT "BlogComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "BlogPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogComment" ADD CONSTRAINT "BlogComment_moderatedByStaffId_fkey" FOREIGN KEY ("moderatedByStaffId") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorStaffId_fkey" FOREIGN KEY ("actorStaffId") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

