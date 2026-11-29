-- Server API reads and writes public tables through the service role; RLS bypass does not replace table GRANTs.
-- Future public tables inherit the same service-role access. No anon/authenticated or auth/storage privileges are changed.

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;
