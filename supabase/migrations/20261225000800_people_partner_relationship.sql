-- Add a neutral relationship label for a romantic partner.
alter table public.people drop constraint people_relationship_tag_check;
alter table public.people add constraint people_relationship_tag_check
  check (relationship_tag in ('partner','mentor','friend','peer','client','family','fellowship','other'));
