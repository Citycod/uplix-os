-- pgTAP: People can use the Partner relationship label.
begin;
select plan(1);

insert into auth.users (id,email)
values ('abababab-abab-4bab-8bab-abababababab','people-partner@test.dev');

select lives_ok($$
  insert into public.people(workspace_id,name,relationship_tag)
  select id,'Partner relationship','partner'
  from public.workspaces where owner_id='abababab-abab-4bab-8bab-abababababab'
$$,'partner is a valid relationship tag');

select * from finish();
rollback;
