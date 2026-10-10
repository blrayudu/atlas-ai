# Atlas AI Product Specification

## 1. Product
Atlas is an AI-powered revenue engine and customer automation platform for small businesses.

The core promise is no longer limited to answering enquiries. Atlas should help businesses **find opportunities, qualify demand, engage prospects, follow up, book appointments, and measure revenue**.

The AI receptionist remains a core product capability, but it is one component of the broader Atlas Revenue Engine.

## 2. Product model

Atlas operates across this lifecycle:

`Opportunity -> Lead -> Conversation -> Qualification -> Appointment -> Customer -> Revenue`

An **opportunity** is a discovered potential demand signal. A **lead** is an opportunity with enough validated information to enter the business lead lifecycle.

## 3. Revenue Engine capabilities

### Discovery
Atlas can discover opportunities through explicit source adapters and connected data sources. Potential source categories include:
- customer-provided CSV/CRM data
- official APIs
- licensed or partner data providers
- permitted public web data
- inbound website activity
- website forms
- email
- WhatsApp
- future approved channels

Atlas must never be designed around unrestricted internet scraping or bypassing authentication, CAPTCHAs, access controls, platform restrictions, or terms of service.

### Intent and fit
Every opportunity should receive explainable signals for:
- product/service relevance
- geographic fit
- ideal-customer fit
- buying intent
- recency
- source confidence
- identity/duplicate confidence
- contactability or consent state where applicable

High-value opportunities should expose a human-readable explanation for why Atlas selected and scored them.

### Qualification
Atlas should determine whether an opportunity is genuinely useful to the business before treating it as a qualified lead.

### Engagement
Atlas can answer questions, provide business information, handle conversations, qualify prospects, and guide them toward the next appropriate action.

### Follow-up
Atlas can run policy-controlled follow-up sequences through approved channels. Follow-up must be bounded, auditable, cancellable, rate-limited, and tenant-scoped.

Atlas must not silently launch broad unsolicited campaigns.

### Conversion
Atlas should support appointment booking, sales-call booking, handoff to humans, and future conversion workflows.

### Revenue attribution
Atlas should eventually connect opportunities and leads to appointments, customers, and attributable revenue so businesses can evaluate Atlas by business outcome rather than lead count alone.

## 4. Existing product surfaces

- `/` marketing landing page
- `/demo` interactive receptionist
- `/dashboard` owner dashboard
- `/leads` lead management
- `/conversations` conversation history
- `/settings` business and AI settings
- `/pricing` pricing and plans
- `/widget` website receptionist widget

Future surfaces may include:
- `/opportunities` discovery inbox
- `/sources` source and connector management
- `/campaigns` controlled acquisition/follow-up workflows
- `/revenue` attribution and ROI analytics

## 5. Business owner experience

The owner should be able to understand:
- what opportunities Atlas discovered
- why each opportunity matters
- which opportunities became leads
- which leads are qualified or hot
- what Atlas communicated
- who is ready to book
- what appointments were created
- which sources and workflows produce customers
- how much revenue Atlas influenced

## 6. Core lifecycle

`DISCOVERED -> REVIEWED -> CONTACTABLE -> ENGAGED -> QUALIFYING -> QUALIFIED -> HOT -> BOOKED -> CONVERTED`

Alternative states include `DUPLICATE`, `INVALID`, `LOST`, and `DO_NOT_CONTACT`.

The existing lead lifecycle remains valid and should be extended rather than replaced.

## 7. Initial industry example

The first demo remains a generic small-business receptionist with a preconfigured dental-clinic example. The underlying platform must remain industry-agnostic.

## 8. AI behavior

Production AI runs server-side through provider adapters. The AI must receive business context and explicit policy boundaries.

Autonomous behavior must never override tenant configuration, usage limits, channel permissions, contact policies, or safety/compliance controls.

## 9. Prototype and production principles

The prototype may use deterministic/mock behavior and local repositories. Production capabilities use Supabase and provider adapters already established in the architecture.

No product feature should require a specific LLM vendor, messaging vendor, calendar vendor, or billing vendor at the domain layer.

## 10. UX principle

Atlas should feel like a serious SaaS revenue platform, not a chatbot or developer demo. Discovery, scoring, explanations, conversations, actions, and revenue outcomes should be clear and auditable.
