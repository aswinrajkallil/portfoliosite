# Phase 8 release gates

The isolated working-copy rehearsal passed. It supports proceeding to a production-like staging validation. The staged adminStats.js syntax error remains an independent release blocker. Reconcile staged/working differences separately under owner authorization and retest the intended immutable release candidate.

Before production: rehearse the actual managed backup/PITR or Database Tools workflow on an independent target; verify recoverable media bytes and provider identity without destructive cleanup; run multi-member transaction/failover and concurrent membership cases; collect explain plans, duplicate checks and latency on an authorized representative snapshot; verify all manual identity/SEO conflicts and quarantine dispositions; validate an operational versioned journal and replay for writes occurring during cutover. Keep legacy routes and frontend consumers compatible and deletion disabled.

Phase 7 added no live migration, automatic conflict decision, production index or new package. The dry-run planner cannot apply canonical decisions. A real production apply and reversal require explicit design, backup, validation and approval.
