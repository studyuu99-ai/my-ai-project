# Security Specification for 마음쉼터 (Maeum-Swimte)

## 1. Data Invariants
- A user can only access their own profile, pets, diaries, and chats.
- IDs must be alphanumeric and limited in size.
- Timestamps must be server-validated.
- Users cannot elevate their own level or points arbitrarily (though in this MVP, we might allow some client-side updates for simplicity, but strictly validated).
- A diary entry must have a valid date and non-empty content.
- A pet must have a valid type.

## 2. The Dirty Dozen Payloads (Rejection Targets)
1. Someone else's UID in a user document creation.
2. Updating someone else's diary entry.
3. Setting an extremely long string for nickname (e.g., 1MB).
4. Injecting a "role: admin" field in a user document.
5. Deleting someone else's pet.
6. Creating a chat message with a future timestamp.
7. Spoofing `userId` in a collection that doesn't belong to the auth user.
8. Updating the `createdAt` field of a diary.
9. Injecting scripts into the `content` of a diary (XSS protection is handled by React, but size limits are rule-based).
10. Creating a pet with an invalid type (e.g., "dragon").
11. Listing diaries of all users (Query Scraper).
12. Updating the `userId` field of a pet.

## 3. Test Runner (Draft)
A `firestore.rules.test.ts` would verify these, but for now we focus on the rules implementation.
