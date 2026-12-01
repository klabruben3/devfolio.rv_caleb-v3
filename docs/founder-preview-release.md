# Founder and KLAB preview — 1 December 2026

This branch remains a review candidate. Following the initial review, the
director approved privacy-only database hardening; migration
`20261201160518_devfolio_private_chat_access` is applied and verified. See
`privacy-hardening-verification.md`. No DNS, alias, redirect, Search Console,
production variable or real email was changed.

## Baseline and destination

- Repository: `klabruben3/devfolio.rv_caleb-v3`, baseline `700f462dc84256754acb95342d16f2cb51cf6b2f`.
- Existing Vercel project: `devfolio-rv-caleb-v3`, `prj_euyw4SV2RrU2EtH3nuKsXkIrNIj0`.
- Existing production: `https://devfolio-rv-caleb-v3.vercel.app`.
- Proposed host: `https://klab.nullorigin.tech`.
- Organization ID: `https://nullorigin.tech/#organization`.
- Person ID: `https://klab.nullorigin.tech/#person`.

The older `devfoliorvcaleb.vercel.app` belongs to another project and is not
covered by this redirect. Immutable and branch previews are never redirected.
The current company preview/release source is maintained separately.

## Free local review

Run `npm ci`, then `node tools/review-build.cjs`. The review build deliberately
uses `https://devfolio-review.invalid`, disables email and redirects, and cannot
write to the live backend. Start it on a local port with `next start`.

Focused checks:

```
node --experimental-strip-types --test tests/chat-notifications.test.mjs tests/notification-routes.test.mjs tests/domain-routing.test.mjs tests/privacy-rollout.test.mjs
```

The SQL tests need `@electric-sql/pglite@0.6.1` in the sibling
`founder-test-tools` folder. That tool is not a runtime dependency. All fixtures,
sessions and deliveries in these tests are fictional. Browser tests intercept
the dummy backend; they do not prove a live login or real delivery.

## Database safety and email configuration

The approved privacy guards are now verified against the hosted project. The
existing single owner, PIN sign-in and guest conversation model are preserved.
No private message rows were inspected. Notification activation and real email
remain unapproved and disabled; browser sign-in acceptance is still separate.

`supabase/proposed/offline-notifications.sql` remains an unapplied proposal.
The privacy bootstrap/guards/verification are already installed: do not reapply
them. The following original rollout sequence is retained for context; consult
the approved follow-up before any further live-database change. Apply notification changes only after explicit live-database
approval, together in a reviewed transaction: install notification proposal,
set its singleton owner to the **existing** owner, run privacy hardening, and
leave `settings.enabled=false`. Its preflight rejects an owner that does not
match the current owner policy. Preserve a reviewed schema/policy backup and
test existing visitor sessions and the owner inbox before enabling anything.
Do not restore broad read policies as an email rollback. Email rollback is
disable the worker and both feature switches; preserve saved messages.

Configuration owner: Ruben or an authorised project administrator. Never put
secrets in browser variables, source control, chat, logs or URLs.

| Variable | Purpose / approval |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Preserve existing app connection for a real release; dummy values in local review. |
| `NEXT_PUBLIC_ADMIN_FUNCTION_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_URL` | Preserve the existing owner PIN-function configuration. |
| `DEVFOLIO_CHAT_EMAIL_ENABLED` | Default false. Separate approval to enable. Database settings must also be enabled. |
| `DEVFOLIO_OWNER_USER_ID` | Existing owner identity, matching the reviewed RLS owner. Server only. |
| `SUPABASE_SERVICE_ROLE_KEY` | Existing project, server only. |
| `RESEND_API_KEY` | Server only; verified sender/account readiness checked before activation. |
| `DEVFOLIO_NOTIFY_FROM` | Verified server-side sender. No visitor-controlled recipient/header. |
| `DEVFOLIO_NOTIFY_TO` | Ruben must confirm the notification inbox. |
| `DEVFOLIO_NOTIFY_INBOX_URL` | Verified portfolio root followed by `#inbox`, no query, token or visitor data. |
| `DEVFOLIO_NOTIFY_WORKER_SECRET` | Server-only caller credential; create/configure only as part of approved activation. |
| `KLAB_REDIRECT_ENABLED` | False until the new host and old redirects are approved and tested. |
| `KLAB_LEGACY_CHAT_MIGRATION_APPROVED` | False until the existing anonymous-session recovery decision is approved. |

Worker: authenticated `POST /api/notifications/worker`. No scheduler is installed
or activated. Decide an approved existing scheduling mechanism, its frequency,
limits and costs before activation. A provider failure leaves the saved message
and durable alert intact. One idempotency key/payload per unread conversation;
retries stop before the provider key-retention window expires. Payment-required
responses block the job and stop the batch. No real email test is authorised.

## Domain migration — requires approval

Read-only checks found no current KLAB CNAME/A record. The root domain is
verified in the existing Vercel team and uses Cloudflare nameservers. Vercel's
exact project recommendation at review time:

```
Type: CNAME
Name: klab
Target: ddbda0135d74250e.vercel-dns-017.com.
```

Recheck immediately before approval. The available Cloudflare credential did
not expose the Null Origin zone; write access and TLS are not verified.

1. Approve exact candidate revisions and hosted release staging. Keep mail and
   redirects off. Prepare the production build with the existing public backend
   configuration; never promote the dummy-backend local review build.
2. Approve adding KLAB to the existing v3 project and the single DNS record.
   Point the new alias at the reviewed candidate before making DNS public.
3. Verify HTTPS/TLS, apex-host redirects, all seven paths and deep links, OG,
   canonical/sitemap, owner PIN/password flow and inbox on the new host.
4. Resolve anonymous chat migration: Supabase browser sessions are host-bound.
   A permanent root redirect prevents existing visitors reaching old-origin
   storage. Keep old access until a recovery plan is accepted; never transfer
   tokens through URLs. Explicit approval is represented by the second gate.
5. Enable only approved legacy-production redirects. Test root and all matching
   paths, campaign/project queries, removal of auth query/fragment values,
   no loops, no private/API redirects, no unrelated-preview redirects.
6. Enable `KLAB_PORTFOLIO_LINK_ENABLED=true` in the **company release build**
   only after KLAB works, then release the company link with approval.
7. After approval, verify Search Console ownership, submit KLAB sitemap and
   inspect its root/projects plus the existing company profile. Search discovery
   and any AI answer are not guaranteed.

Before announcement, rollback can remove the new DNS record/domain mapping.
After announcement, retain KLAB DNS and restore the previous known-good build
on that host; disable redirects first. Restore old project aliases if changed.
Preserve chat data, notification queue and private storage. Do not delete data
or revert privacy protections to roll back content/email.

## Ruben's remaining decisions

- Approve a headshot or keep the text-only founder section.
- Confirm the notification inbox, verified sender and real-email test approval.
- Approve live privacy changes, domain cutover, anonymous-chat recovery,
  rollout and any later email activation separately.
- Personally update LinkedIn Experience to the real company page; confirm that
  company LinkedIn URL before it is used in structured data.
- After KLAB is live, set personal LinkedIn/GitHub website to
  `https://klab.nullorigin.tech/`; company website to
  `https://nullorigin.tech/company`. No social accounts were edited.

Suggested personal headline: “Ruben Caleb | Founder & CEO of Null Origin |
Full-stack software engineer”. Company profile remains the existing `/company`.
