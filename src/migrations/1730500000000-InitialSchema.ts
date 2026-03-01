import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Single migration reflecting the current entity schema.
 * User, Collection, Bid with soft delete, enums, FKs, and indexes.
 */
export class InitialSchema1730500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "collection_status_enum" AS ENUM (
        'active', 'ended', 'closed', 'cancelled'
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "bid_status_enum" AS ENUM (
        'pending', 'accepted', 'rejected'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "user" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        "name" varchar(255) NOT NULL,
        "email" varchar(255) NOT NULL,
        "avatar_url" varchar(512),
        "password_hash" varchar(255) NOT NULL,
        CONSTRAINT "PK_user" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_user_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "collection" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        "user_id" uuid,
        "name" varchar(255) NOT NULL,
        "description" text,
        "image_url" varchar(2048),
        "quantity" int NOT NULL DEFAULT 0,
        "starting_price" decimal(18,2) NOT NULL,
        "current_highest_bid" decimal(18,2),
        "status" "collection_status_enum" NOT NULL DEFAULT 'active',
        "ends_at" TIMESTAMP NOT NULL,
        CONSTRAINT "PK_collection" PRIMARY KEY ("id"),
        CONSTRAINT "FK_collection_user" FOREIGN KEY ("user_id")
          REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "bid" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        "collection_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "price" decimal(18,2) NOT NULL,
        "status" "bid_status_enum" NOT NULL DEFAULT 'pending',
        CONSTRAINT "PK_bid" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bid_collection" FOREIGN KEY ("collection_id")
          REFERENCES "collection"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_bid_user" FOREIGN KEY ("user_id")
          REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_collection_status_ends_at"
      ON "collection" ("status", "ends_at")
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_bid_collection_accepted"
      ON "bid" ("collection_id") WHERE status = 'accepted'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bid_collection_accepted"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_collection_status_ends_at"`);
    await queryRunner.query(`DROP TABLE "bid"`);
    await queryRunner.query(`DROP TABLE "collection"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TYPE "bid_status_enum"`);
    await queryRunner.query(`DROP TYPE "collection_status_enum"`);
  }
}
