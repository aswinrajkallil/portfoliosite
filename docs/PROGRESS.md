# Progress

## Phase 3 — Frontend foundation

- Added lazy `/admin/aswin` admin routing with route-specific noindex metadata and a Vercel SPA fallback.
- Added the shared API client, cached `/api/site` data provider, and verbatim frontend fallback content.
- Kept public components unwired to the data layer for Phase 4.

## Phase 4 - Public content

Connected public sections and metadata to site data and switched contact submissions to the backend API.

## Phase 5 - Admin shell

Added cookie-based admin login, section navigation, overview counts, health status, and shared form and draft components.

## Phase 6 - Projects manager

Added project editing, publication filters, ordering, image uploads, and confirmed deletion.

## Phase 7 - Content editors

Shared the Projects list and ordering logic across content sections. Added skill, experience, education, certificate, and single-record profile forms.

## Phase 8 - Settings and messages

Added grouped settings with partial saves, media uploads, and an inbox with unread counts, replies, and confirmed deletion.

## Phase 9 - Final review

Reviewed frontend imports and storage, improved keyboard focus and admin controls, and documented setup and deployment in ADMIN.md.

## Phase 10 — Jarvis configuration

The Chatbot section at `/admin/aswin/chatbot` controls widget copy, suggested questions, knowledge sources, behaviour and provider parameters. Draft tests use the same prompt builder as live chat. The public site receives only widget fields and contacts OpenRouter only when someone sends a message. Existing settings greetings remain the fallback until a chatbot greeting is saved.

