import { relations } from "drizzle-orm/relations";
import { user, author, item, location, genre, publisher, itemAuthors, itemGenres, itemPublishers } from "./schema";

export const authorRelations = relations(author, ({one, many}) => ({
	user: one(user, {
		fields: [author.ownerUuid],
		references: [user.uuid]
	}),
	itemAuthors: many(itemAuthors),
}));

export const userRelations = relations(user, ({many}) => ({
	authors: many(author),
	items: many(item),
	locations: many(location),
	genres: many(genre),
	publishers: many(publisher),
}));

export const itemRelations = relations(item, ({one, many}) => ({
	user: one(user, {
		fields: [item.ownerUuid],
		references: [user.uuid]
	}),
	location: one(location, {
		fields: [item.locationUuid],
		references: [location.uuid]
	}),
	itemAuthors: many(itemAuthors),
	itemGenres: many(itemGenres),
	itemPublishers: many(itemPublishers),
}));

export const locationRelations = relations(location, ({one, many}) => ({
	items: many(item),
	user: one(user, {
		fields: [location.ownerUuid],
		references: [user.uuid]
	}),
}));

export const genreRelations = relations(genre, ({one, many}) => ({
	user: one(user, {
		fields: [genre.ownerUuid],
		references: [user.uuid]
	}),
	itemGenres: many(itemGenres),
}));

export const publisherRelations = relations(publisher, ({one, many}) => ({
	user: one(user, {
		fields: [publisher.ownerUuid],
		references: [user.uuid]
	}),
	itemPublishers: many(itemPublishers),
}));

export const itemAuthorsRelations = relations(itemAuthors, ({one}) => ({
	item: one(item, {
		fields: [itemAuthors.itemUuid],
		references: [item.uuid]
	}),
	author: one(author, {
		fields: [itemAuthors.authorUuid],
		references: [author.uuid]
	}),
}));

export const itemGenresRelations = relations(itemGenres, ({one}) => ({
	item: one(item, {
		fields: [itemGenres.itemUuid],
		references: [item.uuid]
	}),
	genre: one(genre, {
		fields: [itemGenres.genreUuid],
		references: [genre.uuid]
	}),
}));

export const itemPublishersRelations = relations(itemPublishers, ({one}) => ({
	publisher: one(publisher, {
		fields: [itemPublishers.publisherUuid],
		references: [publisher.uuid]
	}),
	item: one(item, {
		fields: [itemPublishers.itemUuid],
		references: [item.uuid]
	}),
}));