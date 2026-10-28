-- Launch hardening: enforce tenant isolation on every business-owned table.
-- Existing policies are preserved for users/businesses; business_id tables use the
-- canonical owner check so new production tables cannot accidentally ship without RLS.

DO $$
DECLARE
  table_name text;
BEGIN
  FOR table_name IN
    SELECT DISTINCT c.table_name
    FROM information_schema.columns c
    JOIN information_schema.tables t
      ON t.table_schema = c.table_schema
     AND t.table_name = c.table_name
    WHERE c.table_schema = 'public'
      AND c.column_name = 'business_id'
      AND t.table_type = 'BASE TABLE'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS tenant_owner_all ON public.%I', table_name);
    EXECUTE format(
      'CREATE POLICY tenant_owner_all ON public.%I FOR ALL USING (public.is_business_owner(business_id)) WITH CHECK (public.is_business_owner(business_id))',
      table_name
    );
  END LOOP;
END
$$;

-- Messages are tenant-owned through their conversation parent rather than a
-- direct business_id column.
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS messages_owner ON public.messages;
CREATE POLICY messages_owner ON public.messages FOR ALL
USING (
  EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = messages.conversation_id
      AND public.is_business_owner(c.business_id)
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = messages.conversation_id
      AND public.is_business_owner(c.business_id)
  )
);
