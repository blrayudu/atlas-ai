# Atlas AI Product Specification

## 1. Product
Atlas is an AI-powered lead conversion and customer automation platform for small businesses.

The core promise: turn enquiries into qualified leads, appointments, and customers with an AI receptionist and automated follow-up.

## 2. Initial demo
The first demo is a generic small-business receptionist with a preconfigured dental-clinic example. The underlying product must remain industry-agnostic.

## 3. Prototype user journey
1. Visitor lands on Atlas marketing page.
2. Visitor clicks `Try Demo`.
3. Visitor enters the interactive receptionist.
4. Visitor asks a business question.
5. Receptionist answers from demo knowledge.
6. Receptionist qualifies the visitor by asking for relevant details.
7. A lead is created when enough information is captured.
8. Lead receives a simple score and status.
9. Dashboard immediately reflects the new lead.
10. Visitor can simulate booking an appointment.

## 4. Prototype pages
- `/` marketing landing page
- `/demo` interactive receptionist
- `/dashboard` owner dashboard
- `/leads` lead list
- `/conversations` conversation history
- `/settings` business/demo settings
- `/pricing` pricing page

## 5. Dashboard metrics
- Total leads
- Qualified leads
- Hot leads
- Appointments
- Conversion rate
- Recent conversations
- Recent lead activity

## 6. Lead lifecycle
NEW -> QUALIFYING -> QUALIFIED -> HOT -> BOOKED -> CONVERTED

Alternative terminal state: LOST.

## 7. Qualification model
The demo engine should identify intent and collect suitable fields without pretending to be a real human.

For the dental example, useful fields include:
- name
- phone or email
- service/intent
- preferred appointment timing
- notes

## 8. AI behavior
The prototype must use deterministic/mock responses. It must not require a paid LLM API.

The production architecture will later support an LLM provider through a server-side adapter.

## 9. Business owner value
The owner should be able to understand within one demo:
- what enquiries arrived
- which leads are valuable
- what the AI said
- who is ready to book
- how many appointments were created

## 10. Explicitly out of scope for M0-M4
- real WhatsApp API
- Instagram API
- email sending
- real calendar integration
- real payments
- real subscriptions
- production LLM API
- production multi-tenant authentication
- advanced analytics
- autonomous outbound messaging

## 11. UX principle
The product should feel like a serious SaaS product, not a developer demo. Use clear hierarchy, responsive layouts, accessible controls, realistic demo data, loading/empty/error states, and consistent components.
