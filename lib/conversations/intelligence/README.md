# Conversation intelligence

RE-21 establishes a provider-neutral conversation intelligence boundary for understanding inbound replies.

## Flow

`conversation messages -> latest inbound reply -> intent classification -> recommended next action`

The first slice uses deterministic rules so behavior is inspectable and does not require an LLM or external provider.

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

## Safety

- Analysis is tenant-scoped through `businessId` on conversation messages.
- Only inbound `USER` messages are classified as replies.
- `STOP` recommends `STOP_CONTACT`.
- Classification does not send messages, book appointments, or mutate engagement state.
- `UNKNOWN` and empty input are routed to `REVIEW` rather than guessed.
- Future AI providers can implement the same contract without moving provider-specific code into the domain.
