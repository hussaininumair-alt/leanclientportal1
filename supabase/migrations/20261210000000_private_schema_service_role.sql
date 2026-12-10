-- The profile guard trigger runs as the calling role and refers to
-- private.is_super_admin(). Postgres resolves that name, and checks USAGE on
-- the schema, even when the server's admin connection (service_role) makes the
-- change, so invitations failed with "permission denied for schema private".
-- service_role already bypasses RLS; this only lets it read the helpers.
grant usage on schema private to service_role;
grant execute on all functions in schema private to service_role;
