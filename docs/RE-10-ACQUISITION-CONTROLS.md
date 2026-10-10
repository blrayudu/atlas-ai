# RE-10 Acquisition Controls

This slice exposes the existing tenant-scoped discovery scheduler through a focused acquisition controls surface.

## Scope
- view acquisition schedules
- change frequency, run limits, and status
- pause or disable a schedule
- manually trigger an active scheduled run
- show last/next run state

## Safety
- discovery remains bounded by the existing acquisition policy
- the scheduler never sends outbound messages
- contactability and tenant policy remain enforced by the discovery pipeline
- no unrestricted scraping or provider bypass
- no production database migration
- no paid AI dependency
