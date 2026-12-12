-- Remove duplicates before adding unique constraints
DELETE FROM "users" a USING (
  SELECT MIN(id) as id, email FROM "users" GROUP BY email HAVING COUNT(*) > 1
) b WHERE a.email = b.email AND a.id <> b.id;

DELETE FROM "users" a USING (
  SELECT MIN(id) as id, username FROM "users" GROUP BY username HAVING COUNT(*) > 1
) b WHERE a.username = b.username AND a.id <> b.id;

DELETE FROM "profiles" a USING (
  SELECT MIN(id::text)::uuid as id, username FROM "profiles" GROUP BY username HAVING COUNT(*) > 1
) b WHERE a.username = b.username AND a.id <> b.id;

-- Unique constraints
ALTER TABLE "users" ADD CONSTRAINT "users_email_key" UNIQUE ("email");
ALTER TABLE "users" ADD CONSTRAINT "users_username_key" UNIQUE ("username");
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_username_key" UNIQUE ("username");

-- Performance indexes
CREATE INDEX IF NOT EXISTS "links_user_id_order_position_idx"
ON "links"("user_id", "order_position");

CREATE INDEX IF NOT EXISTS "clicks_link_id_created_at_idx"
ON "clicks"("link_id", "created_at");

CREATE INDEX IF NOT EXISTS "clicks_user_id_created_at_idx"
ON "clicks"("user_id", "created_at");

CREATE INDEX IF NOT EXISTS "clicks_ip_address_link_id_created_at_idx"
ON "clicks"("ip_address", "link_id", "created_at");

CREATE INDEX IF NOT EXISTS "profile_views_ip_address_user_id_created_at_idx"
ON "profile_views"("ip_address", "user_id", "created_at");
