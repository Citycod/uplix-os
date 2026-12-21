-- Add the Salary income category to existing and future workspaces.
create or replace function public.seed_finance_categories(p_workspace_id uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.finance_categories(workspace_id,name,kind)
  select p_workspace_id,seed.name,seed.kind
  from (values
    ('Client work','income'),('Other income','income'),('Salary','income'),
    ('Transport','expense'),('Data and airtime','expense'),('Food','expense'),('Rent','expense'),
    ('Family support','expense'),('Giving','expense'),('Tools and subscriptions','expense'),('Other','expense')
  ) as seed(name,kind)
  on conflict (workspace_id,kind,name) do nothing;
$$;

select public.seed_finance_categories(w.id) from public.workspaces w;
