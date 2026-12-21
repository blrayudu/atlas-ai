# Atlas AI Product Specification

## 1. Product

Atlas is **Universal Business Opportunity Intelligence** for freelancers and businesses. Its core promise is to discover commercial demand, understand buyer requirements, match them to capable providers, and help customers convert qualified opportunities into revenue.

Atlas is not initially a job marketplace or bidding platform. It is an intelligence and deal-conversion layer connecting business demand with business supply. The platform supports freelancers, agencies, manufacturers, suppliers, distributors, consultants, startups, and established businesses.

The AI receptionist, conversations, appointments, and follow-up capabilities remain useful modules in the wider Atlas platform; they are not the product's sole identity.

## 2. Product model

`Opportunity -> Qualification -> Customer Match -> Delivery -> Customer Follow-up -> Deal Outcome -> Revenue`

An **opportunity** is a discovered potential demand or commercial signal. A **qualified opportunity** has sufficient source evidence, explicit or otherwise well-supported demand, a relevant requirement, and a usable route for the customer to assess or act on it. A **customer match** explains why a particular freelancer or business can fulfil the requirement.

Expansion announcements and broad market signals remain potential signals until actual buying demand is evidenced. A public contact detail does not imply consent or permission to contact.

## 3. Universal opportunity categories

- Active projects and contracts
- Procurement and tenders
- Outsourcing and service requirements
- Supplier and vendor requests
- Distribution opportunities
- Business partnerships and joint ventures
- Business expansion signals
- Emerging or unmet demand signals

Opportunity classification must be conservative. Ambiguous text remains UNKNOWN rather than being forced into a category.

## 4. Customer intelligence profile

A customer profile can represent a freelancer or an organisation. It should capture:

- Customer type and business identity
- Products, services, and capabilities
- Industries served and customer segments
- Service areas and markets, including remote availability
- Portfolio and proof-of-work references
- Explicit pricing range and currency, when supplied
- Capacity and availability
- Ideal customer and commercial goals

Atlas must never infer currency, geography, capabilities, pricing, or availability from a name, language, or unrelated profile attribute. Missing values remain unknown.

## 5. Shared opportunity intelligence

The long-term architecture uses a shared, normalized opportunity pool with separate customer-match and delivery records. An opportunity is discovered once, deduplicated centrally, and evaluated against eligible customer profiles. One opportunity may match multiple customers, but each match has its own score, explanation, delivery state, and customer outcome.

The shared pool must preserve source provenance, publication time versus capture time, source permissions, freshness, lifecycle state, and contactability. Withdrawn, expired, duplicate, and invalid opportunities must not be presented as active buying demand.

## 6. Matching and qualification

The matching engine should use explainable evidence across product/service compatibility, requirement and buying intent, budget and commercial fit, geography, timeline and urgency, customer capacity and availability, and buyer identity and evidence quality.

Hard eligibility rules override numerical scores. A high score is a ranking aid, not proof of buyer intent or guaranteed conversion. Every delivered opportunity must show its source, evidence, match explanation, known gaps, and contactability status.

## 7. Credit principle

Discovery and internal analysis do not consume customer credits. Credits are consumed only when a qualifying opportunity is successfully delivered to a customer. Invalid, duplicate, or materially misrepresented deliveries should be eligible for review and credit reversal. Conversion ratios are measured from actual delivery outcomes and are not guaranteed marketing claims.

## 8. Source and privacy policy

Potential sources include customer-provided data, official public APIs, permitted public feeds, and licensed or partner sources after review. Atlas must not bypass authentication, CAPTCHAs, access controls, source terms, or rate limits. Public availability does not itself grant reuse rights or permission to contact a person.

Contact permission must be independently established where required. Contact details are shown with provenance; outreach remains customer-initiated unless a separately approved, policy-controlled workflow is introduced.

## 9. Zero-cost prototype and production principles

The active prototype must work without paid AI APIs, paid API keys, or paid API calls. Prefer deterministic, explainable algorithms and free official sources with bounded requests. Do not add a paid dependency or hosted service without explicit approval.

The initial customer opportunity profile in the prototype is stored in the current browser only. It is not yet cloud-synced or shared across devices. Production shared-pool persistence and cross-customer matching require a separately reviewed data model and migration; this specification does not silently authorize a production schema change.

## 10. Existing product modules and UX

The existing receptionist, lead, conversation, appointment, source, and revenue modules should be preserved and connected to the broader opportunity lifecycle over time. Atlas should feel like a serious business intelligence product: evidence, matching rationale, delivery, and outcomes must be transparent and auditable.
