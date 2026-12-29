# VYQARIEL Security Specification

## Data Invariants
1. Only the verified owner account (`xblack160@gmail.com` with `email_verified == true`) can create, update, hide, or delete categories, items, and photo documents.
2. Public visitors can read only categories and items where `visible == true`.
3. Public visitors can read only reviews where `status == 'approved'`.
4. Every newly submitted review must start with `status == 'pending'`, reference an existing visible item, use server timestamp `request.time`, have integer rating 1–5, and pass length bounds.
5. Contact messages are write-only for public visitors (zero public read/list) and readable/manageable exclusively by the verified admin.
6. Every uploaded photo document must be strictly under 500 KB (`sizeBytes <= 500000`), valid `image/jpeg` or `image/webp` base64 data URL, `dataUrl.size() <= 700000`, and tied to `request.auth.uid`.
7. No shadow/ghost fields are allowed on any create or update operation.

## Dirty Dozen Adversarial Payloads
1. **Spoofed Admin Email (`email_verified: false`)**: Admin write with matching email string but unverified token -> DENIED.
2. **Hidden Item Read by Public**: `get /items/hiddenItem` where `visible == false` -> DENIED.
3. **Blanket List of Hidden Reviews**: `list /reviews` without `where('status', '==', 'approved')` -> DENIED.
4. **Auto-Approved Review Injection**: `create /reviews/r1` with `status: 'approved'` -> DENIED.
5. **Orphan Review Creation**: `create /reviews/r2` pointing to non-existent `itemId: 'ghost'` -> DENIED.
6. **Out-of-Range Rating**: `create /reviews/r3` with `rating: 10` or `rating: 0` or `rating: 4.5` -> DENIED.
7. **Shadow Field Injection on Review**: `create /reviews/r4` including extra field `isVerified: true` -> DENIED.
8. **Client Timestamp Forgery**: `create /reviews/r5` with backdated `createdAt` != `request.time` -> DENIED.
9. **Oversized Photo Document**: `create /photos/p1` with `sizeBytes: 900000` or invalid `dataUrl` prefix -> DENIED.
10. **PII Leak on Messages**: `list /messages` or `get /messages/m1` by non-admin -> DENIED.
11. **ID Poisoning**: `create /categories/<200-char-junk>` -> DENIED by `isValidId()`.
12. **Immutable Field Overwrite**: `update /items/i1` changing `createdAt` -> DENIED.
