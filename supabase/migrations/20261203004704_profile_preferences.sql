-- Notifications "Location alerts" toggle and the For You shopping style.
alter table public.profiles
  add column location_alerts boolean not null default true,
  add column shopping_style text not null default 'story'
    check (shopping_style in ('story', 'design'));

grant update (location_alerts, shopping_style) on public.profiles to authenticated;
