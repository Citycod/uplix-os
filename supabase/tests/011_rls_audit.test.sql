-- pgTAP: public tables must enable RLS and cover every granted client operation.
begin;
select plan(2);

with public_tables as (
  select c.oid,c.relname,c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind in ('r','p')
), operations as (
  select t.oid,t.relname,t.relrowsecurity,op.operation,op.command
  from public_tables t
  cross join (values ('SELECT','r'),('INSERT','a'),('UPDATE','w'),('DELETE','d')) op(operation,command)
  where has_table_privilege('authenticated',t.oid,op.operation)
), missing as (
  select o.relname,o.operation
  from operations o
  where not o.relrowsecurity or not exists (
    select 1 from pg_policy p
    where p.polrelid=o.oid
      and (p.polcmd=o.command or p.polcmd='*')
      and (0=any(p.polroles) or (select oid from pg_roles where rolname='authenticated')=any(p.polroles))
  )
)
select ok(not exists(select 1 from missing),
  'RLS and granted authenticated operations covered; missing: ' ||
  coalesce((select string_agg(relname || '/' || operation, ', ' order by relname,operation) from missing),'none'));

select ok(not exists (
  select 1 from pg_policy p
  join pg_class c on c.oid=p.polrelid
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname in ('workspace_members','audit_logs')
    and p.polcmd in ('a','w','d','*')
    and p.polpermissive
    and (0=any(p.polroles) or (select oid from pg_roles where rolname='authenticated')=any(p.polroles))
    and case p.polcmd
      when 'a' then coalesce(pg_get_expr(p.polwithcheck,p.polrelid),'true') <> 'false'
      when 'w' then coalesce(pg_get_expr(p.polqual,p.polrelid),'true') <> 'false'
        and coalesce(pg_get_expr(p.polwithcheck,p.polrelid),'true') <> 'false'
      when 'd' then coalesce(pg_get_expr(p.polqual,p.polrelid),'true') <> 'false'
      when '*' then coalesce(pg_get_expr(p.polqual,p.polrelid),'true') <> 'false'
        and coalesce(pg_get_expr(p.polwithcheck,p.polrelid),'true') <> 'false'
      else false
    end
), 'workspace_members and audit_logs have no permissive client write policies');

select * from finish();
rollback;
