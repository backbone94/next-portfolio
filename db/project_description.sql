create table if not exists project_description (
  slug text primary key,
  description text not null,
  revision integer not null default 1 check (revision > 0)
);
