# Conversation intelligence

RE-21 establishes a provider-neutral conversation intelligence boundary for understanding inbound replies.

## Flow

`conversation messages -> timeline analysis -> latest inbound reply -> intent classification -> conversation state -> recommended next action`

The implementation uses deterministic rules so behavior is inspectable and does not require an LLM or external provider.

## Supported intents

- `INTERESTED`
- `QUESTION`
- `OBJECTION`
- `NOT_INTERESTED`
- `REQUEST_CALLBACK`
- `REQUEST_APPOINTMENT`
- `STOP`
- `UNKNOWN`

Each classification returns a confidence, human-readable reason, and recommended action.

## Conversation state

The state analyzer evaluates the full inbound history while preserving the latest-reply decision:

- `NEW` — no inbound reply yet
- `ACTIVE` — the conversation can continue
- `APPOINTMENT_REQUESTED` — the prospect requests an appointment or meeting
- `CALLBACK_REQUESTED` — the prospect requests later contact
- `STOPPED` — the prospect asks Atlas to stop contact
- `NOT_INTERESTED` — the prospect declines the offer
- `REVIEW` — the latest reply or repeated uncertainty requires review

Repeated `UNKNOWN` replies or repeated objections raise `needsHumanReview`. This is an analysis signal only; it does not mutate engagement state.

## Conversation timeline

The timeline analyzer provides a deterministic operational view of the message history:

- total message count
- inbound and outbound counts
- latest message
- latest inbound message
- latest outbound message
- whether the latest message is an Atlas response and therefore awaiting a reply

The timeline analysis preserves `businessId` and `conversationId` from the conversation history and returns `null` for empty input.

## Safety

- Analysis is tenant-scoped through `businessId` on conversation messages.
- Only inbound `USER` messages are classified as replies.
- `STOP` recommends `STOP_CONTACT` and produces a `STOPPED` conversation state.
- Classification, state analysis, and timeline analysis do not send messages, book appointments, or mutate engagement state.
- `UNKNOWN` and empty input are routed to `REVIEW` rather than guessed.
- Future AI providers can implement the same contracts without moving provider-specific code into the domain.
