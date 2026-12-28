# Brickyard Security Specification

## 1. Data Invariants
- `/users/{userId}` stores private account metadata (`email`, `displayName`, `avatarColor`) and is readable/writable ONLY by `request.auth.uid == userId`.
- `/games/{gameId}` requires `creatorId == request.auth.uid` on create and keeps `id`, `creatorId`, and `createdAt` strictly immutable on update.
- `blocks` is a native list bounded to `<= 160` entries (never JSON strings).
- `status == 'published'` games are readable by everyone; `status == 'draft'` games are readable ONLY by their creator (`resource.data.creatorId == request.auth.uid`).
- `/games/{gameId}/likes/{userId}` enforces `userId == request.auth.uid`, verifies the parent game exists and is published, and updates `/games/{gameId}.likesCount` atomically via `existsAfter`/`getAfter` inside a write batch.
- All `createdAt` / `updatedAt` timestamps must match `request.time`.
- All write operations require verified Google accounts (`request.auth.token.email_verified == true`).

## 2. The "Dirty Dozen" Payloads
1. Unauthenticated create on `/games/g1` -> DENIED (no auth)
2. Spoofed `creatorId` on `/games/g2` (`creatorId != request.auth.uid`) -> DENIED
3. Shadow field injection (`isAdmin: true`) on `/games/g3` create -> DENIED (`hasOnly`)
4. Oversized document ID (`> 128` chars or special chars) -> DENIED (`isValidId`)
5. Oversized `title` (`> 60` chars) or `description` (`> 280` chars) -> DENIED
6. Unbounded `blocks` array (`161` items) -> DENIED (`size() <= 160`)
7. Client-forged `createdAt` timestamp (`!= request.time`) -> DENIED
8. Non-owner reading a `status == 'draft'` game -> DENIED
9. Non-owner updating title/blocks on someone else's published game -> DENIED
10. Non-owner reading another user's `/users/{otherUid}` document (PII) -> DENIED
11. Unpaired like creation without atomic `likesCount + 1` batch update -> DENIED (`getAfter`)
12. Poisoning `playsCount` jump (`+999999` instead of `+1`) -> DENIED
