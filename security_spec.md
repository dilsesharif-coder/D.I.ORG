# Security Specification — DILSE International Smart Learning

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths are denied by default (`match /{document=**} { allow read, write: if false; }`).
2. **Independent Project**: All collections live in the dedicated project `gen-lang-client-0826829394` database `ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba`, completely separate from DILSE Schools SMIS.
3. **Self-Role Lockout**: On user profile creation, users may only register as `student`, `parent`, or `teacher` (with `teacher` locked to `status: 'pending'`). No user may self-assign `course_admin`, `super_admin`, or `status: 'active'` on a teacher role.
4. **PII Isolation**: Emails, phone numbers, guardian names, and student reference codes live under `/users/{userId}/private/{docId}` and are strictly readable/writable only by `isOwner(userId)` or `isAdmin()`.
5. **Email Verification Gate**: Every privileged role lookup (`abudallahwekha@gmail.com`) and standard authenticated write checks `request.auth.token.email_verified == true`.
6. **Immutable Ownership & Timestamps**: `uid`, `createdBy`, `userId`, `studentUid`, `parentUid`, `teacherUid`, `recipientUid`, and `createdAt` cannot be modified after creation. Server timestamp checks (`request.time`) guard creation and update timestamps.
7. **Master Gate Sync**: Subcollections under `users/{userId}/...` (`private`, `enrollments`, `bookmarks`, `notifications`) strictly isolate access to `isOwner(userId)` or `isAdmin()`. Subcollections under `courses/{courseId}/...` (`lessons`, `modules`, `materials`, `announcements`) check parent course existence on create and enforce `published == true` for public reads.
8. **Parent-Link Authorization**: `isLinkedParent(studentUid)` performs a direct O(1) lookup on `/parentLinks/$(request.auth.uid + '_' + studentUid)` requiring `status == 'active'`, allowing verified parents/guardians to view only their linked student's `learnerProgress` and `attendance`.
9. **Payment & Grading Integrity**: Learners may only create `/payments` with `status == 'pending'` and `/submissions` with `status == 'submitted'` and `score == 0`. Only administrators verify payments, and only administrators or approved teachers grade submissions.

## 2. Complete Collection & Subcollection Matrix
- **Core Collections**: `/admins`, `/users`, `/educationLevels`, `/courses`, `/liveClasses`, `/libraryItems`, `/certificates`, `/contactMessages`
- **Extended Top-Level Collections**: `/notifications`, `/payments`, `/assignments`, `/submissions`, `/learnerProgress`, `/attendance`, `/parentLinks`, `/teacherAssignments`
- **User Subcollections (`users/{userId}/...`)**: `private`, `enrollments`, `bookmarks`, `notifications`
- **Course Subcollections (`courses/{courseId}/...`)**: `lessons`, `modules`, `materials`, `announcements`

## 3. Adversarial Red Team Payloads (Rejected by Rules)
1. **Self-Escalation on Profile Create**: `{ role: "super_admin", status: "active" }` -> `PERMISSION_DENIED`.
2. **Auto-Approved Teacher Self-Create**: `{ role: "teacher", status: "active" }` -> `PERMISSION_DENIED`.
3. **Payment Self-Verification**: student creating `/payments/{id}` with `status: "verified"` -> `PERMISSION_DENIED`.
4. **Submission Grade Forgery**: student creating or updating `/submissions/{id}` with `score: 100` or `status: "graded"` -> `PERMISSION_DENIED`.
5. **Unlinked Parent Reading Progress**: parent without active `/parentLinks/{parentUid}_{studentUid}` reading `/learnerProgress/{id}` -> `PERMISSION_DENIED`.
6. **Student Recording Own Attendance**: student writing `/attendance/{id}` -> `PERMISSION_DENIED`.
7. **Self-Approved Parent Link**: parent creating `/parentLinks/{id}` with `status: "active"` -> `PERMISSION_DENIED`.
8. **Teacher Self-Assigning Courses**: teacher writing `/teacherAssignments/{id}` -> `PERMISSION_DENIED`.
9. **Cross-User Bookmark/Inbox Access**: user `u1` reading `/users/u2/bookmarks/{id}` or `/users/u2/notifications/{id}` -> `PERMISSION_DENIED`.
10. **Shadow Field Injection on Notification Read**: owner updating `/notifications/{id}` with `{ read: true, title: "Spoofed" }` -> `PERMISSION_DENIED`.
11. **Orphan Course Subcollection Write**: writing `/courses/nonexistent/modules/{id}` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: creating any record with a backdated `createdAt` -> `PERMISSION_DENIED`.
