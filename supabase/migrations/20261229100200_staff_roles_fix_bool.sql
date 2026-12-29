-- Applied live right after 20261229100100: the first version of that migration wrote the
-- write flag as t/f instead of true/false inside the rewritten admin RPCs. This turns any
-- leftover t/f back into true/false. Harmless when there is nothing to fix.
do $$
declare
  f record;
  def text;
begin
  for f in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and p.prosrc ~ 'public\.staff_can\([^,]+, ''[a-z]+'', [tf]\)'
  loop
    def := pg_get_functiondef(f.oid);
    def := regexp_replace(def, '(public\.staff_can\([^,]+, ''[a-z]+'', )t\)', '\1true)', 'g');
    def := regexp_replace(def, '(public\.staff_can\([^,]+, ''[a-z]+'', )f\)', '\1false)', 'g');
    execute def;
  end loop;
end $$;
