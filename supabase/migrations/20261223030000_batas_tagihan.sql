-- Paling banyak 20 tagihan per tongkrongan dalam 24 jam. Pemakaian biasa hanya
-- dua kali sehari, jadi batas ini cuma menahan penyalahgunaan.
-- Pembuatan tagihan sudah mengunci tongkrongannya, jadi hitungannya tepat.
create function public.batasi_tagihan() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (
    select count(*) from public.tagihan t
    where t.tongkrongan_id = new.tongkrongan_id and t.dibuat > now() - interval '24 hours'
  ) >= 20 then
    raise exception 'terlalu banyak tagihan' using errcode = 'MR422';
  end if;
  return new;
end $$;

create trigger batasi_tagihan before insert on public.tagihan
  for each row execute function public.batasi_tagihan();

revoke all on function public.batasi_tagihan() from public, anon, authenticated;
