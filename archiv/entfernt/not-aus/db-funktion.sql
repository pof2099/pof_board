CREATE OR REPLACE FUNCTION public.notaus_db_loeschen()
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare n jsonb := '{}'::jsonb; c bigint;
begin
  delete from docs; get diagnostics c = row_count; n := n || jsonb_build_object('docs', c);
  delete from docs_backup; get diagnostics c = row_count; n := n || jsonb_build_object('sicherungen', c);
  delete from snapshots; get diagnostics c = row_count; n := n || jsonb_build_object('snapshots', c);
  delete from bib_text; get diagnostics c = row_count; n := n || jsonb_build_object('bib', c);
  delete from rhino_versions; delete from rhino_files; get diagnostics c = row_count; n := n || jsonb_build_object('rhino', c);
  delete from invites; delete from sessions; delete from members; delete from owner_sessions;
  return n;
end $function$;
-- Tabelle notaus(id int pk, aktiv bool, hash text, salt text, gesetzt timestamptz, ausgeloest timestamptz, fehlversuche jsonb) bleibt bestehen.
