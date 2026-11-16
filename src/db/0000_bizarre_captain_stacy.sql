-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TABLE "user" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	"google_uid" varchar NOT NULL,
	"email" varchar NOT NULL,
	"name" varchar NOT NULL,
	"profile_picture_url" varchar
);
--> statement-breakpoint
CREATE TABLE "author" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	"ownerUuid" uuid,
	"name" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	"ownerUuid" uuid,
	"description" varchar NOT NULL,
	"year" integer NOT NULL,
	"locationUuid" uuid
);
--> statement-breakpoint
CREATE TABLE "typeorm_metadata" (
	"type" varchar NOT NULL,
	"database" varchar,
	"schema" varchar,
	"table" varchar,
	"name" varchar,
	"value" text
);
--> statement-breakpoint
CREATE TABLE "location" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	"ownerUuid" uuid,
	"description" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "genre" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	"ownerUuid" uuid,
	"description" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publisher" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	"ownerUuid" uuid,
	"name" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_authors" (
	"itemUuid" uuid NOT NULL,
	"authorUuid" uuid NOT NULL,
	CONSTRAINT "PK_37f4c94c8988b2ab1f60d288c26" PRIMARY KEY("itemUuid","authorUuid")
);
--> statement-breakpoint
CREATE TABLE "item_genres" (
	"itemUuid" uuid NOT NULL,
	"genreUuid" uuid NOT NULL,
	CONSTRAINT "PK_780a13922e913df4709bed934e1" PRIMARY KEY("itemUuid","genreUuid")
);
--> statement-breakpoint
CREATE TABLE "item_publishers" (
	"itemUuid" uuid NOT NULL,
	"publisherUuid" uuid NOT NULL,
	CONSTRAINT "PK_4e997476fddc4c49679df9c16a7" PRIMARY KEY("itemUuid","publisherUuid")
);
--> statement-breakpoint
ALTER TABLE "author" ADD CONSTRAINT "FK_87219d8d5b68ea2598e6a5fe066" FOREIGN KEY ("ownerUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "FK_4d1a90eed01fc6f443198d30eac" FOREIGN KEY ("ownerUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "FK_c6b197b3228f9beffb5a93e4503" FOREIGN KEY ("locationUuid") REFERENCES "public"."location"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location" ADD CONSTRAINT "FK_6c70bf90a70a258abbf1e5da4d9" FOREIGN KEY ("ownerUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genre" ADD CONSTRAINT "FK_fc3cb57ed2d551066f78e9f8c44" FOREIGN KEY ("ownerUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publisher" ADD CONSTRAINT "FK_bb84c0b066b54842eab59c50ff1" FOREIGN KEY ("ownerUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_authors" ADD CONSTRAINT "FK_97837f5ba7d9fec1bb69a8dc9a7" FOREIGN KEY ("itemUuid") REFERENCES "public"."item"("uuid") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "item_authors" ADD CONSTRAINT "FK_fadcfccc647b4e379ce60b4fb46" FOREIGN KEY ("authorUuid") REFERENCES "public"."author"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_genres" ADD CONSTRAINT "FK_4b8c3aa8f4f556f06e5dfec46f2" FOREIGN KEY ("itemUuid") REFERENCES "public"."item"("uuid") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "item_genres" ADD CONSTRAINT "FK_d06004fddad3130689943d8a9f3" FOREIGN KEY ("genreUuid") REFERENCES "public"."genre"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_publishers" ADD CONSTRAINT "FK_46d25603d12cdaa5c1b79cdd4ef" FOREIGN KEY ("publisherUuid") REFERENCES "public"."publisher"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_publishers" ADD CONSTRAINT "FK_a27d279f912ee2e8b22546eb98b" FOREIGN KEY ("itemUuid") REFERENCES "public"."item"("uuid") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "IDX_97837f5ba7d9fec1bb69a8dc9a" ON "item_authors" USING btree ("itemUuid" uuid_ops);--> statement-breakpoint
CREATE INDEX "IDX_fadcfccc647b4e379ce60b4fb4" ON "item_authors" USING btree ("authorUuid" uuid_ops);--> statement-breakpoint
CREATE INDEX "IDX_4b8c3aa8f4f556f06e5dfec46f" ON "item_genres" USING btree ("itemUuid" uuid_ops);--> statement-breakpoint
CREATE INDEX "IDX_d06004fddad3130689943d8a9f" ON "item_genres" USING btree ("genreUuid" uuid_ops);--> statement-breakpoint
CREATE INDEX "IDX_46d25603d12cdaa5c1b79cdd4e" ON "item_publishers" USING btree ("publisherUuid" uuid_ops);--> statement-breakpoint
CREATE INDEX "IDX_a27d279f912ee2e8b22546eb98" ON "item_publishers" USING btree ("itemUuid" uuid_ops);
*/