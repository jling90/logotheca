# Logotheca Lexicon Schemas

## Overview

Logotheca defines custom Lexicon schemas under the `pub.logotheca.*` namespace. These schemas describe the record types stored in user PDSes and the Logotheca-operated PDS.

> **Namespace**: We use `pub.logotheca` assuming ownership of `logotheca.pub` domain. Adjust if using a different domain.

---

## Schema Registry

| NSID | Type | Owner | Description |
|------|------|-------|-------------|
| `pub.logotheca.link.metadata` | record | Logotheca PDS | Canonical link metadata (title, preview, etc.) |
| `pub.logotheca.link.recommendation` | record | User PDS | A link the user has read/recommends |
| `pub.logotheca.link.bookmark` | record | User PDS | A link in the user's reading list (to-read) |
| `pub.logotheca.collection` | record | User PDS | A curated collection of links |
| `pub.logotheca.defs` | defs | — | Shared type definitions |

---

## Shared Definitions

### `pub.logotheca.defs`

```json
{
  "lexicon": 1,
  "id": "pub.logotheca.defs",
  "defs": {
    "linkRef": {
      "type": "object",
      "description": "Reference to a link metadata record",
      "required": ["uri", "cid"],
      "properties": {
        "uri": {
          "type": "string",
          "format": "at-uri",
          "description": "AT URI of the link metadata record"
        },
        "cid": {
          "type": "string",
          "format": "cid",
          "description": "CID of the link metadata record at time of reference"
        }
      }
    },
    "collectionRef": {
      "type": "object",
      "description": "Reference to a collection record",
      "required": ["uri", "cid"],
      "properties": {
        "uri": {
          "type": "string",
          "format": "at-uri"
        },
        "cid": {
          "type": "string",
          "format": "cid"
        }
      }
    },
    "platform": {
      "type": "string",
      "description": "Known content platform",
      "knownValues": [
        "substack",
        "medium",
        "wordpress",
        "ghost",
        "beehiiv",
        "buttondown",
        "revue",
        "twitter",
        "threads",
        "reddit",
        "hackernews",
        "personal",
        "other"
      ]
    },
    "readingStatus": {
      "type": "string",
      "description": "User's reading status for a link",
      "knownValues": ["read", "reading", "to-read", "abandoned"]
    }
  }
}
```

---

## Record Schemas

### `pub.logotheca.link.metadata`

Canonical metadata for a URL. Stored in the **Logotheca PDS**. One record per unique URL.

**Record key**: URL hash (SHA-256, base32 encoded, truncated)

```json
{
  "lexicon": 1,
  "id": "pub.logotheca.link.metadata",
  "defs": {
    "main": {
      "type": "record",
      "description": "Metadata for a URL, enriched from source",
      "key": "tid",
      "record": {
        "type": "object",
        "required": ["url", "createdAt"],
        "properties": {
          "url": {
            "type": "string",
            "format": "uri",
            "maxLength": 2048,
            "description": "Canonical URL of the content"
          },
          "title": {
            "type": "string",
            "maxLength": 500,
            "description": "Title of the content"
          },
          "description": {
            "type": "string",
            "maxLength": 1000,
            "description": "Description or excerpt"
          },
          "author": {
            "type": "string",
            "maxLength": 200,
            "description": "Author name if available"
          },
          "siteName": {
            "type": "string",
            "maxLength": 200,
            "description": "Name of the site/publication"
          },
          "platform": {
            "type": "ref",
            "ref": "pub.logotheca.defs#platform"
          },
          "image": {
            "type": "blob",
            "accept": ["image/jpeg", "image/png", "image/webp"],
            "maxSize": 1000000,
            "description": "Preview image (og:image)"
          },
          "publishedAt": {
            "type": "string",
            "format": "datetime",
            "description": "Publication date if available"
          },
          "wordCount": {
            "type": "integer",
            "minimum": 0,
            "description": "Estimated word count"
          },
          "readingTimeMinutes": {
            "type": "integer",
            "minimum": 0,
            "description": "Estimated reading time"
          },
          "tags": {
            "type": "array",
            "items": {
              "type": "string",
              "maxLength": 100
            },
            "maxLength": 20,
            "description": "Tags extracted from source"
          },
          "createdAt": {
            "type": "string",
            "format": "datetime",
            "description": "When this metadata record was created"
          },
          "updatedAt": {
            "type": "string",
            "format": "datetime",
            "description": "When this metadata was last refreshed"
          }
        }
      }
    }
  }
}
```

---

### `pub.logotheca.link.recommendation`

A user's record indicating they've read and recommend a link. Stored in the **user's PDS**.

**Record key**: TID (timestamp-based ID)

```json
{
  "lexicon": 1,
  "id": "pub.logotheca.link.recommendation",
  "defs": {
    "main": {
      "type": "record",
      "description": "A link the user has read and recommends",
      "key": "tid",
      "record": {
        "type": "object",
        "required": ["link", "createdAt"],
        "properties": {
          "link": {
            "type": "ref",
            "ref": "pub.logotheca.defs#linkRef",
            "description": "Reference to the link metadata"
          },
          "url": {
            "type": "string",
            "format": "uri",
            "maxLength": 2048,
            "description": "Original URL (denormalized for resilience)"
          },
          "commentary": {
            "type": "string",
            "maxLength": 2000,
            "description": "User's thoughts on the content"
          },
          "rating": {
            "type": "integer",
            "minimum": 1,
            "maximum": 5,
            "description": "Optional rating (1-5)"
          },
          "collections": {
            "type": "array",
            "items": {
              "type": "ref",
              "ref": "pub.logotheca.defs#collectionRef"
            },
            "maxLength": 10,
            "description": "Collections this link belongs to"
          },
          "topics": {
            "type": "array",
            "items": {
              "type": "string",
              "maxLength": 100
            },
            "maxLength": 10,
            "description": "User-defined topic tags"
          },
          "createdAt": {
            "type": "string",
            "format": "datetime"
          }
        }
      }
    }
  }
}
```

---

### `pub.logotheca.link.bookmark`

A link in the user's reading list (to-read). Stored in the **user's PDS**.

**Record key**: TID

```json
{
  "lexicon": 1,
  "id": "pub.logotheca.link.bookmark",
  "defs": {
    "main": {
      "type": "record",
      "description": "A link saved to read later",
      "key": "tid",
      "record": {
        "type": "object",
        "required": ["link", "createdAt"],
        "properties": {
          "link": {
            "type": "ref",
            "ref": "pub.logotheca.defs#linkRef"
          },
          "url": {
            "type": "string",
            "format": "uri",
            "maxLength": 2048,
            "description": "Original URL (denormalized)"
          },
          "note": {
            "type": "string",
            "maxLength": 500,
            "description": "Why saved / reminder note"
          },
          "priority": {
            "type": "string",
            "knownValues": ["high", "normal", "low"],
            "default": "normal"
          },
          "source": {
            "type": "string",
            "knownValues": ["manual", "suggested", "imported"],
            "description": "How this bookmark was added"
          },
          "createdAt": {
            "type": "string",
            "format": "datetime"
          }
        }
      }
    }
  }
}
```

---

### `pub.logotheca.collection`

A user-curated collection of links. Stored in the **user's PDS**.

**Record key**: TID or user-defined slug

```json
{
  "lexicon": 1,
  "id": "pub.logotheca.collection",
  "defs": {
    "main": {
      "type": "record",
      "description": "A curated collection of reading recommendations",
      "key": "any",
      "record": {
        "type": "object",
        "required": ["name", "createdAt"],
        "properties": {
          "name": {
            "type": "string",
            "maxLength": 100,
            "description": "Collection name"
          },
          "description": {
            "type": "string",
            "maxLength": 500,
            "description": "What this collection is about"
          },
          "visibility": {
            "type": "string",
            "knownValues": ["public", "unlisted", "private"],
            "default": "public"
          },
          "coverImage": {
            "type": "blob",
            "accept": ["image/jpeg", "image/png", "image/webp"],
            "maxSize": 1000000
          },
          "aiGenerated": {
            "type": "boolean",
            "description": "Whether this collection was AI-generated"
          },
          "createdAt": {
            "type": "string",
            "format": "datetime"
          },
          "updatedAt": {
            "type": "string",
            "format": "datetime"
          }
        }
      }
    }
  }
}
```

---

## URI Patterns

### Examples

```
# Link metadata (Logotheca PDS)
at://did:plc:logotheca/pub.logotheca.link.metadata/3k2y4x...

# User recommendation
at://did:plc:alice/pub.logotheca.link.recommendation/3k2y4x...

# User bookmark
at://did:plc:alice/pub.logotheca.link.bookmark/3k2y4x...

# User collection
at://did:plc:alice/pub.logotheca.collection/philosophy-reads
at://did:plc:alice/pub.logotheca.collection/3k2y4x...
```

---

## Zod Schemas (TypeScript)

These Zod schemas mirror the Lexicon definitions for runtime validation:

```typescript
// src/lib/lexicon/schemas.ts

import { z } from 'zod';

// Shared refs
export const linkRefSchema = z.object({
  uri: z.string().startsWith('at://'),
  cid: z.string(),
});

export const collectionRefSchema = z.object({
  uri: z.string().startsWith('at://'),
  cid: z.string(),
});

// Platform enum
export const platformSchema = z.enum([
  'substack',
  'medium',
  'wordpress',
  'ghost',
  'beehiiv',
  'buttondown',
  'revue',
  'twitter',
  'threads',
  'reddit',
  'hackernews',
  'personal',
  'other',
]);

// Link metadata (Logotheca PDS)
export const linkMetadataSchema = z.object({
  url: z.string().url().max(2048),
  title: z.string().max(500).optional(),
  description: z.string().max(1000).optional(),
  author: z.string().max(200).optional(),
  siteName: z.string().max(200).optional(),
  platform: platformSchema.optional(),
  imageUrl: z.string().url().optional(), // Resolved blob URL
  publishedAt: z.string().datetime().optional(),
  wordCount: z.number().int().min(0).optional(),
  readingTimeMinutes: z.number().int().min(0).optional(),
  tags: z.array(z.string().max(100)).max(20).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

// Recommendation (User PDS)
export const recommendationSchema = z.object({
  link: linkRefSchema,
  url: z.string().url().max(2048),
  commentary: z.string().max(2000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  collections: z.array(collectionRefSchema).max(10).optional(),
  topics: z.array(z.string().max(100)).max(10).optional(),
  createdAt: z.string().datetime(),
});

// Bookmark (User PDS)
export const bookmarkSchema = z.object({
  link: linkRefSchema,
  url: z.string().url().max(2048),
  note: z.string().max(500).optional(),
  priority: z.enum(['high', 'normal', 'low']).default('normal'),
  source: z.enum(['manual', 'suggested', 'imported']).optional(),
  createdAt: z.string().datetime(),
});

// Collection (User PDS)
export const collectionSchema = z.object({
  name: z.string().max(100),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
  aiGenerated: z.boolean().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

// Type exports
export type LinkRef = z.infer<typeof linkRefSchema>;
export type Platform = z.infer<typeof platformSchema>;
export type LinkMetadata = z.infer<typeof linkMetadataSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
export type Bookmark = z.infer<typeof bookmarkSchema>;
export type Collection = z.infer<typeof collectionSchema>;
```

---

## Evolution Strategy

Per AT Protocol guidelines:

1. **Add optional fields** — Safe, backwards compatible
2. **Use open unions** — Allow future extension
3. **Don't require new fields** — Breaks existing records
4. **Version via new NSID** — `pub.logotheca.link.recommendationV2` if breaking changes needed

---

## References

- [AT Protocol Lexicon Spec](https://atproto.com/specs/lexicon)
- [Lexicon Style Guide](https://atproto.com/guides/lexicon-style-guide)
- [Bluesky Custom Schemas Guide](https://docs.bsky.app/docs/advanced-guides/custom-schemas)
