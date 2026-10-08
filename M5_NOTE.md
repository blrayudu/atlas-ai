# M5 — Conversations

## Scope
- conversation domain types
- browser-local conversation repository
- demo message persistence
- lead linkage
- conversation inbox
- conversation detail view
- search and status visibility

## Prototype boundary
- no Supabase
- no production auth
- no paid AI APIs
- no WhatsApp, email, or calendar integrations
- browser localStorage remains the prototype persistence layer

## Acceptance
- [ ] Demo messages persist into a conversation
- [ ] Conversation can link to a captured lead
- [ ] Conversation status reflects qualification/booking
- [ ] `/conversations` lists conversations
- [ ] Conversation detail shows message history
- [ ] Search filters conversation content
- [ ] CI lint and build pass
