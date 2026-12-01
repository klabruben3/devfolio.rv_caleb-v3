# Approved privacy hardening and lint follow-up — 1 December 2026

The director approved the tested database privacy hardening after reviewing the
founder preview. This approval does not authorise a site release, domain change,
email activation, scheduler, paid resource or billing change.

## Applied database change

- Existing project: `yurgprgfgoabvydpwgxt` (Devfolio).
- Migration: `20261201160518_devfolio_private_chat_access`.
- Composition: `supabase/proposed/privacy-bootstrap.sql`, followed by
  `privacy-hardening.sql`, followed by `privacy-verify.sql` in the migration's
  transaction, with bounded statement and lock timeouts.
- Only the settings prerequisite and privacy guards were installed. The owner
  is derived from the existing matching owner policies and verified against the
  existing account. No new owner or account was retained.
- All 13 original policies remain byte-for-byte unchanged. Eight restrictive
  policies intersect them. Unauthenticated access to chats, visitors and
  messages is revoked; authenticated guest visitors keep their own access.
- Public presence reads and existing owner presence updates are preserved.
- Before and after counts were zero chats, zero visitors and zero messages.
  Synthetic access-test records, including temporary auth rows, were created
  only inside a deliberately rolled-back subtransaction. No test data remains.
- The settings notification switch remains false. Notification capture
  triggers, workers and recurring schedules were not installed or enabled.

The source files remain in `proposed` because the notification package is still
unreleased. Do not reapply the privacy files to this database: the migration
history already records their installation. The notification proposal now
recognises the existing disabled settings table and preserves its owner.

## Verification

`tests/privacy-rollout.test.mjs` recreates the live policy definitions with
fictional owner IDs in local PGlite, including their original role predicates
and ownership joins. It verifies access to a conversation that existed before
the migration, plus the exact privacy verification SQL used in the hosted
migration. That SQL checks visitor create/restore/contact-update/reply-read,
cross-conversation denial, ownership-transfer denial, owner impersonation
denial, owner inbox/read/reply/presence, unauthenticated denial and fixture
rollback. A post-migration metadata read confirms the live guards, unchanged
original policies, same owner and disabled email.

These are database-role tests, not a fresh live password/PIN browser sign-in.
The authorised browser limitation from the founder handoff still applies.

## Advisor review

The advisor continues to flag existing timestamp functions' mutable search
paths and disabled leaked-password protection. No unrelated auth setting was
changed, and no payment/upgrade was enabled.

The new narrow `devfolio_is_owner()` helper is deliberately executable only by
authenticated users. It takes no parameters, returns only whether the verified
current `auth.uid()` matches the private owner setting, uses an empty fixed
search path and cannot select arbitrary visitor data or mutate anything. The
advisor flags this intentional definer RPC; anonymous execution is revoked.
The private settings table intentionally has no browser policies (deny all).
Guest-access policy advisories are expected for the existing anonymous-sign-in
chat model; the restrictive ownership guards and unauthenticated revocations
are verified separately. Do not disable guest access indiscriminately.

References: https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable
and https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable

## Code repairs kept in preview

- Navigation ordering uses React state rather than reading mutable refs during
  rendering; existing PIN navigation item IDs are unchanged.
- Project selection closes its preview in the selection event.
- Restored chat state and inbox availability derive from current context data.
- Initial private loads wait for browser-session restoration. Chat subscriptions
  track the active conversation and clean up when it changes.
- Pointer-mode detection uses an external media-query subscription; transient
  presence text has cancellable timers.
- SVG initial positions are deterministic during rendering; animation refs are
  read only by effects and event handlers.
- Copy punctuation, decorative SVG images, icon labels and the server-generated
  social image's required native image markup satisfy the lint configuration.

Email and domain gates remain off. The broad founder release instructions are
otherwise unchanged, except the approved privacy step is now complete. A real
production-configured release, real-account browser acceptance, domain/session
migration and email activation still require their respective approvals.
