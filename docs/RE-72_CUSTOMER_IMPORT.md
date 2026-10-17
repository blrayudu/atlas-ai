# RE-72 Customer Import

Atlas accepts a bounded CSV import from the authenticated `/leads` surface.

## Required columns

- `name`
- `email` or `phone`

## Optional columns

- `source`
- `status`
- `score`
- `service`
- `preferred_time`
- `notes`

## Limits

- 250 data rows per import
- 512 KB maximum CSV size
- Duplicate identities inside one import are rejected
- Existing tenant leads matching email or phone are updated

Imports are tenant-scoped and do not trigger outbound messaging or campaigns.
