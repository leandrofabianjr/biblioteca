import { pgTable, uuid, timestamp, varchar, foreignKey, integer, text, index, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const user = pgTable("user", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	googleUid: varchar("google_uid").notNull(),
	email: varchar().notNull(),
	name: varchar().notNull(),
	profilePictureUrl: varchar("profile_picture_url"),
});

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
			foreignColumns: [user.uuid],
			name: "FK_87219d8d5b68ea2598e6a5fe066"
		}),
]);

export const item = pgTable("item", {
	uuid: uuid().default(sql`uuid_generate_v4()`).primaryKey().notNull(),
	createdAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp({ mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp({ mode: 'string' }),
	ownerUuid: uuid(),
	description: varchar().notNull(),
	year: integer().notNull(),
	locationUuid: uuid(),
}, (table) => [
	foreignKey({
			columns: [table.ownerUuid],
			foreignColumns: [user.uuid],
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
			foreignColumns: [user.uuid],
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
			foreignColumns: [user.uuid],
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
			foreignColumns: [user.uuid],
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
