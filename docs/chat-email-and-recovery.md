# Chat email and guest recovery

This extends the existing visitor and owner inbox. It does not replace authentication, create an email login, or enable a domain cutover.

## Mail behaviour

- Guests can chat without giving an email. The separate email receipt control requires consent and a six-digit verification code. The older contact-details form does not subscribe someone to receipts.
- Verification codes expire after ten minutes, allow five incorrect attempts, and are HMAC-bound to the authenticated guest and email. Requests are limited to three per user/address per hour and twenty globally per hour, with a sixty-second resend interval.
- Saved visitor messages atomically update the unread summary and queue mail when the owner has no fresh, available heartbeat. A heartbeat expires after 120 seconds; a stale public presence flag alone cannot suppress notifications.
- The owner gets an unread-conversation notice. A consenting, verified visitor gets one automatic offline acknowledgement per unread batch. Reading the conversation ends the batch and cancels pending mail. Email replies stay separate from Devfolio messages.
- The sender display name is configured as Ruben Caleb. Use an existing verified sending address and a confirmed business reply route. The owner recipient is read from private database configuration, never from a visitor request.
- Delivery uses private rows, two-minute leases, bounded retries, a 23-hour retry window and provider idempotency keys. Twenty newly attempted jobs per hour is the global job limit. Unsubscribing cancels queued visitor receipts; an email already in delivery may still arrive.
- Acknowledgement links use the conversation's allowed public origin. Changing that origin cannot change a delivery payload after its first attempt.

## Server configuration

`DEVFOLIO_VISITOR_EMAIL_ENABLED` is off unless explicitly set to `true`. Configure these only on the intended deployment environment:

- Secrets: `RESEND_API_KEY`, `DEVFOLIO_MAIL_SERVER_SECRET`, `CRON_SECRET`.
- Configuration: `DEVFOLIO_MAIL_FROM`, `DEVFOLIO_MAIL_REPLY_TO`, `DEVFOLIO_MAIL_SITE_URL`.

The server capability must contain at least 256 random bits. Only its SHA-256 digest belongs in `devfolio_private.mail_config.key_hash`. The private mail API also checks the caller's signed JWT and conversation ownership for guest operations. This avoids placing a broad service-role credential in the application. Never print secrets, put them in a `NEXT_PUBLIC_` variable, or commit a runtime configuration file.

The hosted additive migrations are recorded in `supabase/applied/20261203045828_devfolio_verified_offline_mail.sql` and `supabase/applied/20261203054034_devfolio_mail_conversation_origin.sql`. Existing owner settings and public access policies were preserved. The older offline-notifications proposal remains unapplied and separately disabled.

Install disabled first. During acceptance, restrict private configuration to an explicitly labelled QA chat and the owner's confirmed inbox. Do not backfill subscriptions from historical visitor contact details. Remove QA restrictions only for an approved release after real receipt and inbox acceptance. The scheduled worker is `/api/chat-mail/worker`; it requires the Vercel cron bearer secret. Saved messages remain in the inbox if the provider is unavailable.

## Guest continuity and cutover

A failed visitor lookup must not sign the guest out. Setup first checks for an existing guest and conversation and reuses an incomplete setup where possible. Owner sign-in clears guest UI state; owner unread counts derive from current rows rather than relying on realtime `old` fields.

From the branded host, a guest can explicitly open the older host's `/recover-guest` consent page. Only an authenticated anonymous guest with an owned conversation can transfer. The receiver requires the exact old origin, the expected popup and a one-time nonce. Credentials travel only through a targeted browser message, never a URL. Validation occurs in memory before changing the new origin's stored session. An existing new-origin session is not replaced, and a failed transfer does not revoke the older session. Owner sessions are excluded.

KLAB cutover remains a separate decision. Leave `KLAB_REDIRECT_ENABLED` and `KLAB_LEGACY_CHAT_MIGRATION_APPROVED` off. A future platform redirect must preserve access to `/recover-guest` and the old-origin application APIs; do not promote an older catch-all redirect unchanged. At an approved cutover, verify HTTPS again and update the owner-inbox mail base URL to the verified branded host. The owner must authenticate on that origin separately.

Local browser origin simulation and mocked failure checks are not a deployed cutover acceptance or physical-device test. Private mail receipts, account identifiers and full verification notes belong outside this repository.
