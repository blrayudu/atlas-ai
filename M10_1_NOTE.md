# M10.1 — Usage & Plan Foundation

## Scope
- Define Free, Pro, and Business plan limits in application code.
- Ensure every business receives a Free subscription and current-month usage row.
- Add tenant-scoped usage snapshot and atomic usage-consumption RPCs.
- Keep billing-provider integration out of this milestone.

## Initial limits
| Plan | AI messages / month | Leads / month | Appointments / month |
| --- | ---: | ---: | ---: |
| Free | 100 | 50 | 10 |
| Pro | 1,000 | 500 | 100 |
| Business | 5,000 | 5,000 | 1,000 |

## Security
- Usage RPCs require an authenticated user and verify business ownership through `is_business_owner`.
- Usage increments are atomic at the database level.
- No billing secrets or provider SDKs are introduced.

## Deferred
- Stripe/customer/subscription lifecycle.
- Public widget usage enforcement.
- Distributed rate limiting.
- Usage dashboard UI.
- Overage billing and add-ons.
