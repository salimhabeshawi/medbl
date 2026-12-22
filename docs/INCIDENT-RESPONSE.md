# Incident Response Plan

1. **Detection:** Uptime monitor (`/api/health`), Sentry alerts, Supabase Usage/Security Advisor, Vercel logs, or report sent to `contact@medbl.et`.
2. **Triage (severity):**
   - **SEV-1 (P0):** Active breach, exposed secret, mass deletion, or full outage → respond immediately.
   - **SEV-2 (P1):** Spam/bot flood, partial outage, compromised member account → respond within 2 hours.
   - **SEV-3 (P2):** Non-critical bug or isolated bad submission → normal queue.
3. **Containment:** Follow [RUNBOOK.md](./RUNBOOK.md) (disable signups, demote staff, ban abusive user via `ban_user`, rollback Vercel deploy, rotate leaked secrets).
4. **Eradication:** Patch root cause on a branch, add pgTAP/unit regression test, push forward-fix migration.
5. **Recovery:** Restore deleted rows from `audit_log` or encrypted daily backup; run `scripts/security-smoke.sh https://medbl.et`.
6. **Post-mortem template:**
   - Date / duration / severity
   - Root cause & timeline
   - Impact (users/poems affected)
   - Fix applied & follow-up prevention tasks
