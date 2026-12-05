-- Members from outside Indonesia: accept any E.164 number, not only +62.
alter table public.players
  drop constraint players_whatsapp_check,
  drop constraint players_guardian_whatsapp_check,
  add constraint players_whatsapp_check check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  add constraint players_guardian_whatsapp_check check (guardian_whatsapp is null or guardian_whatsapp ~ '^\+[1-9][0-9]{7,14}$');
