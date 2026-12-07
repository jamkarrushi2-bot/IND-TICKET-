# IND TICKET Security Specification

## Data Invariants
1. A `users/{userId}` document can only be created with `role == 'user'`, `uid == request.auth.uid`, and `walletBalanceINR == 0` (users cannot self-mint wallet credits or elevate to admin).
2. A `users/{userId}/private/info` document containing PII (`email`, `phone`) is readable and writable strictly by the verified owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`).
3. A `bookings/{bookingId}` document can only be created by the verified authenticated user (`userId == request.auth.uid`), strictly with `isDemoMode == true` and `status in ['DEMO_PREVIEW', 'AWAITING_PROVIDER']` via client SDK so no client can fabricate a confirmed ticket or paid receipt.
4. Once a booking reaches terminal status `REFUNDED`, non-admin users cannot mutate it.
5. `coupons/{couponId}`, `platformSettings/{settingId}`, and `admins/{adminUid}` are writable exclusively by verified admins (`isAdmin()`).
6. All `create` and `update` timestamps (`createdAt`, `updatedAt`) must equal `request.time`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Elevation**: Creating `/users/{uid}` with `role: "admin"` -> DENIED by `role == 'user'`.
2. **Shadow Field Injection**: Updating `/users/{uid}` with extra field `isVerified: true` -> DENIED by `affectedKeys().hasOnly(...)`.
3. **Wallet Self-Minting**: Updating `/users/{uid}` `walletBalanceINR` from client -> DENIED by `affectedKeys().hasOnly(['displayName', 'preferredLanguage', 'updatedAt'])`.
4. **Fake Confirmed Ticket**: Creating `/bookings/{id}` with `status: "CONFIRMED"` or `isDemoMode: false` -> DENIED by `isValidBooking()`.
5. **Cross-User Booking Scraping**: `list` on `/bookings` without `where('userId', '==', uid)` -> DENIED by `resource.data.userId == request.auth.uid || isAdmin()`.
6. **PII Blanket Read**: Non-owner `get` on `/users/{otherUid}/private/info` -> DENIED by `isOwner(userId) || isAdmin()`.
7. **Email Spoofing Admin Bypass**: Token with `email: "jamkarrushi2@gmail.com"` and `email_verified: false` -> DENIED by `request.auth.token.email_verified == true`.
8. **ID Poisoning**: Creating `/bookings/<200-char-junk-id>` -> DENIED by `isValidId(bookingId)` (`<= 128` chars, alphanumeric/underscore/hyphen).
9. **Terminal State Tampering**: User updating a `REFUNDED` booking back to `DEMO_PREVIEW` -> DENIED by terminal state lock `existing().status != 'REFUNDED'`.
10. **Timestamp Spoofing**: Creating a booking with client-backdated `createdAt` -> DENIED by `incoming().createdAt == request.time`.
11. **Non-Admin Coupon Creation**: Regular user creating `/coupons/FREE100` -> DENIED by `isAdmin()`.
12. **Review Impersonation**: Creating `/reviews/{id}` with `userId: "<otherUid>"` -> DENIED by `incoming().userId == request.auth.uid`.
