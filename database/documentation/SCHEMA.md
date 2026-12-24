# Database Schema Documentation

**Engine**: File-based JSON datastore (`database/db.json`) with atomic `.tmp` write-and-rename persistence (`src/lib/db.js`).

## Collections

### `users` (Array)
- `id` (string, UUID): Primary identifier
- `name` (string): User display name
- `email` (string, unique, lowercase): User email
- `passwordHash` (string): `salt:scryptDerivedKey`
- `role` (string): `"customer"` (default)
- `createdAt` (string, ISO-8601): Creation timestamp

### `carts` (Object)
- Keyed by user ID or session ID.

### `orders` (Array)
- Order records.

### `newsletter` (Array)
- `email` (string, unique, lowercase): Subscriber email
- `subscribedAt` (string, ISO-8601): Subscription timestamp
