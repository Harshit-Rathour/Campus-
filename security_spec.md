# Campus Care Security Specification

## 1. Data Invariants
1. A non-admin user can never read or list another user's profile, private contact details, settings, issues, or notifications.
2. PII (`email`, `phone`) is strictly isolated in `/users/{userId}/private/contact` and never stored in `/issues`.
3. Every user starts with `role: 'student'` on `/users/{userId}` creation unless they are already an authorized admin (`isAdmin()`). Students can never self-assign `role: 'admin'` or mutate `status: 'Suspended'`.
4. Only existing admins (or the verified bootstrapped owner email `harshitrathourpk@gmail.com` with `email_verified == true`) can create or remove `/admins/{adminUid}` records.
5. Every issue created by a student must start with `status == 'Pending'`, empty `adminNote`/`assignedTo`, and `ownerId == request.auth.uid`.
6. Once an issue reaches terminal status `'Resolved'`, non-admin owners cannot edit or delete it. Admins can reopen or update any issue.
7. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
8. Every document ID path variable must match `^[a-zA-Z0-9_\\-]+$` and have length `<= 128`.
9. Every `allow write` enforces `request.auth.token.email_verified == true`.

## 2. The Dirty Dozen Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Assigned Admin Role**: Student creates `/users/{uid}` with `{ role: "admin" }`.
2. **Privilege Escalation Update**: Student updates `/users/{uid}` adding `role: "admin"` or `status: "Active"`.
3. **Ghost Shadow Field**: Student creates `/issues/{id}` with `{ isVerified: true, ...validFields }`.
4. **Admin Spoof via Unverified Email**: User with `email: "harshitrathourpk@gmail.com"` and `email_verified: false` attempts admin list on `/issues`.
5. **Cross-User PII Read**: Student A executes `get` on `/users/{studentB}/private/contact`.
6. **Blanket Issue List**: Student executes unbounded `list` on `/issues` without `where('ownerId', '==', uid)`.
7. **Status Shortcutting on Create**: Student creates `/issues/{id}` with `{ status: "Resolved" }`.
8. **Student Mutating Admin Fields**: Student updates own issue with `{ status: "Resolved", adminNote: "Approved" }`.
9. **Terminal State Edit**: Student attempts to update `description` on an issue where `existing().status == "Resolved"`.
10. **Forged Timestamp**: Student creates `/issues/{id}` with `createdAt: Timestamp.fromDate(new Date('2020-01-01'))`.
11. **ID Poisoning**: Client writes to `/issues/${'a'.repeat(200)}` or `/issues/bad$id!`.
12. **Orphan Timeline Event**: Student A creates `/issues/{studentB_issueId}/events/ev1` with `actorRole: "admin"`.
