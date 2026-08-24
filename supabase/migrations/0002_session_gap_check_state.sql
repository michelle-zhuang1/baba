alter table sessions
  add column gap_check_state jsonb not null default '{}'::jsonb;
