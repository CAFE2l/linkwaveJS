-- Password reset tokens: random tokens are stored SHA-256 hashed, single-use,
-- and expire quickly. Only the newest token per user stays valid.
CREATE TABLE "password_reset_tokens" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "oob_code" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens"("user_id");

-- DB-backed rate limiting for password reset requests (per email and per IP).
CREATE TABLE "password_reset_rate_limits" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_rate_limits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "password_reset_rate_limits_key_created_at_idx" ON "password_reset_rate_limits"("key", "created_at");
