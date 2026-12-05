CREATE TABLE "item_place" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"itemUuid" uuid NOT NULL,
	"placeUuid" uuid NOT NULL,
	"libraryUuid" uuid NOT NULL,
	"startedAt" timestamp,
	"endedAt" timestamp,
	CONSTRAINT "item_place_dates_check" CHECK ("item_place"."endedAt" IS NULL OR "item_place"."startedAt" IS NULL OR "item_place"."endedAt" >= "item_place"."startedAt")
);
--> statement-breakpoint
CREATE TABLE "library" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"ownerUuid" uuid NOT NULL,
	"name" varchar NOT NULL,
	"isDefault" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "library_share" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"libraryUuid" uuid NOT NULL,
	"email" varchar NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "place" (
	"uuid" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"libraryUuid" uuid NOT NULL,
	"parentUuid" uuid,
	"description" varchar NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"deletedAt" timestamp,
	CONSTRAINT "place_not_own_parent" CHECK ("place"."parentUuid" IS DISTINCT FROM "place"."uuid")
);
--> statement-breakpoint
CREATE TABLE "special_user" (
	"userUuid" uuid NOT NULL,
	"type" varchar NOT NULL,
	CONSTRAINT "special_user_userUuid_type_pk" PRIMARY KEY("userUuid","type"),
	CONSTRAINT "special_user_type_check" CHECK ("special_user"."type" IN ('ADM'))
);
--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "libraryUuid" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "place_uuid_library_unique" ON "place" USING btree ("uuid","libraryUuid");--> statement-breakpoint
CREATE UNIQUE INDEX "item_uuid_library_unique" ON "item" USING btree ("uuid","libraryUuid");--> statement-breakpoint
ALTER TABLE "item_place" ADD CONSTRAINT "item_place_itemUuid_libraryUuid_item_uuid_libraryUuid_fk" FOREIGN KEY ("itemUuid","libraryUuid") REFERENCES "public"."item"("uuid","libraryUuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_place" ADD CONSTRAINT "item_place_placeUuid_libraryUuid_place_uuid_libraryUuid_fk" FOREIGN KEY ("placeUuid","libraryUuid") REFERENCES "public"."place"("uuid","libraryUuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library" ADD CONSTRAINT "library_ownerUuid_user_uuid_fk" FOREIGN KEY ("ownerUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_share" ADD CONSTRAINT "library_share_libraryUuid_library_uuid_fk" FOREIGN KEY ("libraryUuid") REFERENCES "public"."library"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place" ADD CONSTRAINT "place_libraryUuid_library_uuid_fk" FOREIGN KEY ("libraryUuid") REFERENCES "public"."library"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place" ADD CONSTRAINT "place_parentUuid_libraryUuid_place_uuid_libraryUuid_fk" FOREIGN KEY ("parentUuid","libraryUuid") REFERENCES "public"."place"("uuid","libraryUuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "special_user" ADD CONSTRAINT "special_user_userUuid_user_uuid_fk" FOREIGN KEY ("userUuid") REFERENCES "public"."user"("uuid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "item_place_one_active" ON "item_place" USING btree ("itemUuid") WHERE "item_place"."endedAt" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "library_one_default_per_owner" ON "library" USING btree ("ownerUuid") WHERE "library"."isDefault" AND "library"."deletedAt" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "library_share_unique_active_email" ON "library_share" USING btree ("libraryUuid",lower(btrim("email"))) WHERE "library_share"."deletedAt" IS NULL;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_libraryUuid_library_uuid_fk" FOREIGN KEY ("libraryUuid") REFERENCES "public"."library"("uuid") ON DELETE no action ON UPDATE no action;
