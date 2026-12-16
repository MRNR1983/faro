create table if not exists reportes (
  id bigserial primary key,
  codigo text unique not null,
  nota_id text,
  pagina text,
  tipo text,
  texto text not null,
  correo text not null,
  verificado boolean default false,
  estado text default 'abierto',
  fecha timestamptz default now()
);
alter table reportes enable row level security;
