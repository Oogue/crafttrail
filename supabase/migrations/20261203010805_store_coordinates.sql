-- Plain latitude/longitude next to the PostGIS location, for the app's map
-- pin picker (generated, always in sync, read-only).
alter table public.stores
  add column lat double precision generated always as (extensions.st_y(location::extensions.geometry)) stored,
  add column lng double precision generated always as (extensions.st_x(location::extensions.geometry)) stored;
