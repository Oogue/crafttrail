-- PostGIS for store locations and distance queries.
-- Installed in the `extensions` schema so its objects are not exposed
-- through the public API schema.
create extension if not exists postgis with schema extensions;
