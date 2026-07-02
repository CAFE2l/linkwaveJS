ALTER TABLE "clicks"
ADD COLUMN "event_type" TEXT NOT NULL DEFAULT 'link_click';

CREATE TABLE "profile_views" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "ip_address" TEXT,
    "country" TEXT,
    "city" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "profile_views_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "profile_views_user_id_created_at_idx"
ON "profile_views"("user_id", "created_at");

ALTER TABLE "profile_views"
ADD CONSTRAINT "profile_views_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
