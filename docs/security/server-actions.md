# Server Actions & Route Handlers Security Matrix

All Server Actions are public POST endpoints. Every mutating action authenticates server-side, checks DB roles/RLS, validates input, and applies rate limits (`lib/rate-limit.ts`).

| Action / Route | Auth Required | Role / Ownership Check | Input Validation | Rate Limited | Error Handling |
|---|---|---|---|---|---|
| `login` | No | Public auth | Email/password | `loginIp` (100/15m), `loginEmail` (8/15m) | `mapAuthError` + `logSecurityEvent`; sends the sign-in email |
| `signup` | No | Public auth | Email/password | `signupIp` (60/1h) | `mapAuthError` |
| `signOut` | No | Session signout | None | No | Redirect `/` |
| `requestPasswordReset` | No | Public (neutral response) | `emailSchema` | `passwordReset` (30/1h/IP), `passwordResetPause` (1/65s/email), `passwordResetEmail` (5/1h/email) | Neutral success; limits and a failed CAPTCHA are reported, and are the same with or without an account |
| `completePasswordReset` | Yes | Valid recovery session | Min 8 chars | Via Auth | `mapAuthError`; sends the password email |
| `GET /auth/callback` | No | Exchanges PKCE code | Code length + `safeRedirectPath` | `oauthCallbackIp` (150/5m) | Fixed error message; sends the sign-in email |
| `GET /auth/confirm` | No | Checks the one-time hash of an emailed link | Length; fixed targets only | `oauthCallbackIp` (150/5m) | Fixed error message; sends the sign-in email |
| `POST /api/poems/[id]/view` | No | `Origin`/`Sec-Fetch-Site`, `isbot`, 6h `HttpOnly` cookie | UUID | `viewIncrement` (1000/1h/IP) | Status-only JSON |
| `POST /api/poems/[id]/share` | No | `Origin`/`Sec-Fetch-Site`; daily caps inside `record_poem_share()` | UUID | In the database (10/poem/day/user; 200/poem/day anonymous) | Status only |
| `GET /api/health` | No | Read-only DB ping (2.5s timeout) | None | Vercel WAF recommended | `{status:"ok"/"error"}` |
| `toggleFavorite` | Yes | `user.id` + RLS (`not is_banned()`) | Poem ID | `toggleFavorite` (60/1m/user) | Generic error |
| `submitPoem` | Yes | `user.id` + RLS + cap trigger (`not is_banned()`) | Category + XOR + DB CHECKs | `submitPoem` (30/1h/user) | Friendly error |
| `updateMySubmission` | Yes | Own + `pending` + RLS (`not is_banned()`) | Category + XOR + DB CHECKs | `editSubmission` (30/15m/user) | Friendly error |
| `cancelMySubmission` | Yes | Own + `pending` + RLS | Submission ID | `cancelSubmission` (20/15m/user) | Friendly error |
| `reportPoem` | Yes | `user.id` + RLS (`auth.uid() = reported_by and not is_banned()`) | `reportSchema` | `reportPoem` (10/1h/user) | Friendly error |
| `cancelMyReport` | Yes | Own + `open` + RLS | Poem ID | `cancelReport` (20/15m/user) | Friendly error |
| `savePoetProfile` | Yes | `upsert_my_poet_profile` (`auth.uid()`) | Name/year + DB CHECKs | `profileUpdate` (10/1h/user) | Friendly error |
| `changeEmail` | Yes | Authenticated + dual confirm | Email | `accountChange` (5/1h/user) | `mapAuthError` |
| `changePassword` | Yes | Authenticated + current password | Password | `accountChange` (5/1h/user) | `mapAuthError`; sends the password email |
| `exportMyData` | Yes | `export_my_data()` (`auth.uid()` only) | None | `accountExport` (5/1h/user) | `mapDbError` |
| `deleteMyAccount` | Yes | `delete_my_account()` (refuses staff) | Typed `DELETE` | `accountDelete` (3/1h/user) | `mapDbError` + audit log |
| `createCategory` / `updateCategory` / `deleteCategory` | Yes | `is_staff()` (server + RPC + RLS) | Required names + DB CHECKs | `moderationAction` (60/1m/user) | Friendly error |
| `approveSubmission` / `rejectSubmission` / `updateSubmission` | Yes | `is_staff()` (server + RPC + RLS) | `rejectionReasonSchema` + DB CHECKs | `moderationAction` (60/1m/user) | Friendly error |
| `removePoem` / `restorePoem` / `eraseRemovedPoem` / `banMember` / `unbanMember` | Yes | `is_staff()` (server + RPC) | Zod: UUID, reason 1–500 | `moderationAction` (60/1m/user) | Fixed error codes + audit log |
| `updatePoem` / `updatePoet` / `setPoetVerified` / `mergePoets` / `removeMemberPoems` / `dismissReport` | Yes | `is_staff()` (server + RPC) | Zod + DB CHECKs | `moderationAction` (60/1m/user) | Error codes + audit log |
| `rejectAsRepeat` / `completePoem` / `compareTexts` / `dismissRepeat` / `markAsCopy` | Yes | `is_staff()` (server + RPC) | Zod + DB CHECKs, refused if the submission changed | `moderationAction` (60/1m/user) | Error codes + audit log |
| `clearRemovedFavorite` | Yes | Own rows only (RPC) | UUID | `toggleFavorite` (60/1m/user) | Fixed result |
| `markReportDisputed` / `republishDisputedPoem` | Yes | `is_staff()` (server + RLS) | Report ID | `moderationAction` (60/1m/user) | Friendly error |
| `searchUsers` | Yes | `is_super_admin()` (server + RPC) | Zod, 2+ characters, `LIKE` escaped | `adminSearch` (120/1m/user) | Fixed error codes |
| `addModerator` / `removeModerator` | Yes | `is_super_admin()` (server + `set_moderator()`) | UUID | `moderationAction` (60/1m/user) | Fixed error codes + audit log |
