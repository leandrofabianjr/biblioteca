import { boolean, check, foreignKey, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const user = pgTable("user", {
	id: uuid("uuid").default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	googleUid: varchar("google_uid"),
	email: varchar().notNull(),
	emailVerified: boolean("email_verified").default(false).notNull(),
	name: varchar().notNull(),
	image: varchar("profile_picture_url"),
});

export const specialUser = pgTable("special_user", {
	userUuid: uuid().notNull().references(() => user.id),
	type: varchar().notNull(),
}, (table) => [
	primaryKey({ columns: [table.userUuid, table.type] }),
	check("special_user_type_check", sql`${table.type} IN ('ADM')`),
]);

// Estruturas conferidas na base de desenvolvimento apos a BIB-027.
export const library = pgTable("library", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	ownerUuid: uuid().notNull().references(() => user.id),
	name: varchar().notNull(),
	isDefault: boolean().default(false).notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
}, (table) => [
	uniqueIndex("library_one_default_per_owner").on(table.ownerUuid).where(sql`${table.isDefault} AND ${table.deletedAt} IS NULL`),
]);

export const libraryShare = pgTable("library_share", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	libraryUuid: uuid().notNull().references(() => library.uuid),
	email: varchar().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
}, (table) => [
	uniqueIndex("library_share_unique_active_email").on(table.libraryUuid, sql`lower(btrim(${table.email}))`).where(sql`${table.deletedAt} IS NULL`),
]);

export const place = pgTable("place", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	libraryUuid: uuid().notNull().references(() => library.uuid),
	parentUuid: uuid(),
	description: varchar().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
}, (table) => [
	uniqueIndex("place_uuid_library_unique").on(table.uuid, table.libraryUuid),
	foreignKey({ columns: [table.parentUuid, table.libraryUuid], foreignColumns: [table.uuid, table.libraryUuid] }),
	check("place_not_own_parent", sql`${table.parentUuid} IS DISTINCT FROM ${table.uuid}`),
]);

export const itemPlace = pgTable("item_place", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	itemUuid: uuid().notNull(),
	placeUuid: uuid().notNull(),
	libraryUuid: uuid().notNull(),
	startedAt: timestamp({ mode: 'string' }),
	endedAt: timestamp({ mode: 'string' }),
}, (table) => [
	foreignKey({ columns: [table.itemUuid, table.libraryUuid], foreignColumns: [item.uuid, item.libraryUuid] }),
	foreignKey({ columns: [table.placeUuid, table.libraryUuid], foreignColumns: [place.uuid, place.libraryUuid] }),
	uniqueIndex("item_place_one_active").on(table.itemUuid).where(sql`${table.endedAt} IS NULL`),
	check("item_place_dates_check", sql`${table.endedAt} IS NULL OR ${table.startedAt} IS NULL OR ${table.endedAt} >= ${table.startedAt}`),
]);

export const session = pgTable("session", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	expiresAt: timestamp({ mode: 'string' }).notNull(),
	token: text().notNull().unique(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	ipAddress: text(),
	userAgent: text(),
	userId: uuid().notNull().references(() => user.id, { onDelete: "cascade" }),
}, (table) => [
	index("IDX_session_user_id").on(table.userId),
]);

export const account = pgTable("account", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	accountId: text().notNull(),
	providerId: text().notNull(),
	userId: uuid().notNull().references(() => user.id, { onDelete: "cascade" }),
	accessToken: text(),
	refreshToken: text(),
	idToken: text(),
	accessTokenExpiresAt: timestamp({ mode: 'string' }),
	refreshTokenExpiresAt: timestamp({ mode: 'string' }),
	scope: text(),
	password: text(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("IDX_account_user_id").on(table.userId),
]);

export const verification = pgTable("verification", {
	id: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	identifier: text().notNull(),
	value: text().notNull(),
	expiresAt: timestamp({ mode: 'string' }).notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("IDX_verification_identifier").on(table.identifier),
]);

export const author = pgTable("author", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	ownerUuid: uuid(),
	name: varchar().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.ownerUuid],
			foreignColumns: [user.id],
			name: "FK_87219d8d5b68ea2598e6a5fe066"
		}),
]);

export const item = pgTable("item", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	ownerUuid: uuid(),
	libraryUuid: uuid().notNull().references(() => library.uuid),
	description: varchar().notNull(),
	year: integer().notNull(),
	locationUuid: uuid(),
	isbn: varchar({ length: 13 }),
	coverUrl: text("cover_url"),
	subtitle: text(),
	synopsis: text(),
	language: varchar({ length: 16 }),
	pageCount: integer("page_count"),
	googleBooksVolumeId: text("google_books_volume_id"),
}, (table) => [
	uniqueIndex("item_uuid_library_unique").on(table.uuid, table.libraryUuid),
	foreignKey({
			columns: [table.ownerUuid],
			foreignColumns: [user.id],
			name: "FK_4d1a90eed01fc6f443198d30eac"
		}),
	foreignKey({
			columns: [table.locationUuid],
			foreignColumns: [location.uuid],
			name: "FK_c6b197b3228f9beffb5a93e4503"
		}),
]);

export const typeormMetadata = pgTable("typeorm_metadata", {
	type: varchar().notNull(),
	database: varchar(),
	schema: varchar(),
	table: varchar(),
	name: varchar(),
	value: text(),
});

export const location = pgTable("location", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	ownerUuid: uuid(),
	description: varchar().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.ownerUuid],
			foreignColumns: [user.id],
			name: "FK_6c70bf90a70a258abbf1e5da4d9"
		}),
]);

export const genre = pgTable("genre", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	ownerUuid: uuid(),
	description: varchar().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.ownerUuid],
			foreignColumns: [user.id],
			name: "FK_fc3cb57ed2d551066f78e9f8c44"
		}),
]);

export const publisher = pgTable("publisher", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	ownerUuid: uuid(),
	name: varchar().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.ownerUuid],
			foreignColumns: [user.id],
			name: "FK_bb84c0b066b54842eab59c50ff1"
		}),
]);

export const itemAuthors = pgTable("item_authors", {
	itemUuid: uuid().notNull(),
	authorUuid: uuid().notNull(),
}, (table) => [
	index("IDX_97837f5ba7d9fec1bb69a8dc9a").using("btree", table.itemUuid.asc().nullsLast().op("uuid_ops")),
	index("IDX_fadcfccc647b4e379ce60b4fb4").using("btree", table.authorUuid.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.itemUuid],
			foreignColumns: [item.uuid],
			name: "FK_97837f5ba7d9fec1bb69a8dc9a7"
		}).onUpdate("cascade").onDelete("cascade"),
	foreignKey({
			columns: [table.authorUuid],
			foreignColumns: [author.uuid],
			name: "FK_fadcfccc647b4e379ce60b4fb46"
		}),
	primaryKey({ columns: [table.itemUuid, table.authorUuid], name: "PK_37f4c94c8988b2ab1f60d288c26"}),
]);

export const itemGenres = pgTable("item_genres", {
	itemUuid: uuid().notNull(),
	genreUuid: uuid().notNull(),
}, (table) => [
	index("IDX_4b8c3aa8f4f556f06e5dfec46f").using("btree", table.itemUuid.asc().nullsLast().op("uuid_ops")),
	index("IDX_d06004fddad3130689943d8a9f").using("btree", table.genreUuid.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.itemUuid],
			foreignColumns: [item.uuid],
			name: "FK_4b8c3aa8f4f556f06e5dfec46f2"
		}).onUpdate("cascade").onDelete("cascade"),
	foreignKey({
			columns: [table.genreUuid],
			foreignColumns: [genre.uuid],
			name: "FK_d06004fddad3130689943d8a9f3"
		}),
	primaryKey({ columns: [table.itemUuid, table.genreUuid], name: "PK_780a13922e913df4709bed934e1"}),
]);

export const itemPublishers = pgTable("item_publishers", {
	itemUuid: uuid().notNull(),
	publisherUuid: uuid().notNull(),
}, (table) => [
	index("IDX_46d25603d12cdaa5c1b79cdd4e").using("btree", table.publisherUuid.asc().nullsLast().op("uuid_ops")),
	index("IDX_a27d279f912ee2e8b22546eb98").using("btree", table.itemUuid.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.publisherUuid],
			foreignColumns: [publisher.uuid],
			name: "FK_46d25603d12cdaa5c1b79cdd4ef"
		}),
	foreignKey({
			columns: [table.itemUuid],
			foreignColumns: [item.uuid],
			name: "FK_a27d279f912ee2e8b22546eb98b"
		}).onUpdate("cascade").onDelete("cascade"),
	primaryKey({ columns: [table.itemUuid, table.publisherUuid], name: "PK_4e997476fddc4c49679df9c16a7"}),
]);
