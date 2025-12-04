import { relations } from "drizzle-orm/relations";

import { users, bookmarks, links, collections, collectionItems, recommendations } from "./schema";

export const bookmarksRelations = relations(bookmarks, ({one}) => ({
	user: one(users, {
		fields: [bookmarks.userDid],
		references: [users.did]
	}),
	link: one(links, {
		fields: [bookmarks.linkId],
		references: [links.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	bookmarks: many(bookmarks),
	collections: many(collections),
	recommendations: many(recommendations),
}));

export const linksRelations = relations(links, ({many}) => ({
	bookmarks: many(bookmarks),
	collectionItems: many(collectionItems),
	recommendations: many(recommendations),
}));

export const collectionsRelations = relations(collections, ({one, many}) => ({
	user: one(users, {
		fields: [collections.userDid],
		references: [users.did]
	}),
	collectionItems: many(collectionItems),
}));

export const collectionItemsRelations = relations(collectionItems, ({one}) => ({
	collection: one(collections, {
		fields: [collectionItems.collectionId],
		references: [collections.id]
	}),
	link: one(links, {
		fields: [collectionItems.linkId],
		references: [links.id]
	}),
}));

export const recommendationsRelations = relations(recommendations, ({one}) => ({
	user: one(users, {
		fields: [recommendations.userDid],
		references: [users.did]
	}),
	link: one(links, {
		fields: [recommendations.linkId],
		references: [links.id]
	}),
}));