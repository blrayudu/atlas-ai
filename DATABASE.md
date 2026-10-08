# Atlas AI Database Specification

## Status
Not connected in the prototype. This document defines the target production schema so prototype code does not paint us into a corner.

## Multi-tenant rule
Every business-owned record must be scoped to `business_id` directly or through a parent relation. Production authorization will enforce tenant isolation with Supabase RLS.

## Tables

### users
- id
- email
- name
- created_at

### businesses
- id
- owner_id
- business_name
- industry
- website
- phone
- email
- timezone
- created_at

### ai_agents
- id
- business_id
- name
- type
- system_prompt
- status
- created_at

### knowledge_base
- id
- business_id
- title
- content
- source_url
- created_at

### leads
- id
- business_id
- name
- email
- phone
- source
- status
- score
- created_at
- updated_at

### conversations
- id
- business_id
- lead_id
- channel
- status
- started_at
- ended_at

### messages
- id
- conversation_id
- sender
- message
- timestamp
- metadata

### appointments
- id
- business_id
- lead_id
- scheduled_at
- status
- created_at

### automations
- id
- business_id
- name
- trigger
- action
- enabled
- created_at

### usage
- id
- business_id
- month
- ai_messages
- leads
- appointments

### subscriptions
- id
- business_id
- plan
- status
- billing_cycle
- created_at

## Prototype rule
Do not create production database migrations during M0 unless explicitly requested. The prototype may use a mock repository with equivalent domain types.
