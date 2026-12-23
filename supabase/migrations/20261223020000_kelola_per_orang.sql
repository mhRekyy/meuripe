-- Satu link kelola per pembayar di satu tongkrongan, penggantian link yang
-- bocor, dan penutupan saldo impas dengan persetujuan dua pihak.
--
-- MEMUTUS AKSES: semua link kelola lama mati saat migration ini jalan. Tagihan
-- lama tetap ada, tetapi tidak bisa dikelola lagi.

-- 1. Link kelola pindah dari tagihan ke orang. Kolom lama dihapus tanpa disalin.

alter table public.orang
  add column hash_kelola text unique check (hash_kelola ~ '^[0-9a-f]{64}$');
alter table public.tagihan drop column hash_kelola;

create or replace function public.terbukti_pembayar(p_tongkrongan uuid, p_orang uuid, p_bukti text[]) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1 from public.orang o
    where o.tongkrongan_id = p_tongkrongan and o.id = p_orang and o.hash_kelola = any (p_bukti)
  )
$$;

create or replace function public.kunci_tagihan(p_token text, p_hash_kelola text default null)
returns public.tagihan
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan;
begin
  perform 1 from public.tongkrongan g
    where g.id = (select t.tongkrongan_id from public.tagihan t where t.token_teman = p_token)
    for update;
  select * into v_tagihan from public.tagihan t where t.token_teman = p_token;
  if v_tagihan.id is null then
    raise exception 'tagihan tidak ada' using errcode = 'MR404';
  end if;
  if p_hash_kelola is not null
    and not public.terbukti_pembayar(v_tagihan.tongkrongan_id, v_tagihan.pembayar_id, array[p_hash_kelola]) then
    raise exception 'bukan pengelola' using errcode = 'MR403';
  end if;
  return v_tagihan;
end $$;

create or replace function public.buat_tagihan(
  p_nama text, p_total bigint, p_info text,
  p_token_tongkrongan text, p_token_teman text, p_hash_kelola text
) returns void
language plpgsql set search_path = ''
as $$
declare
  v_nama text := public.bersihkan(p_nama);
  v_tongkrongan uuid;
  v_orang uuid := gen_random_uuid();
  v_tagihan uuid;
begin
  insert into public.tongkrongan (nama, token) values ('Tongkrongan ' || v_nama, p_token_tongkrongan)
    returning id into v_tongkrongan;
  insert into public.orang (id, tongkrongan_id, nama, hash_kelola)
    values (v_orang, v_tongkrongan, v_nama, p_hash_kelola);
  insert into public.tagihan (tongkrongan_id, pembayar_id, total_dibayar, info_bayar, token_teman)
    values (v_tongkrongan, v_orang, p_total, btrim(p_info), p_token_teman)
    returning id into v_tagihan;
  insert into public.tagihan_orang (tagihan_id, orang_id) values (v_tagihan, v_orang);
end $$;

-- Pembayar yang sudah punya link kelola tetap memakai link itu. p_hash_kelola
-- hanya terpakai untuk yang baru pertama kali bayarin ("kelolaBaru").
drop function public.tambah_tagihan(text, text, bigint, text, text, text, text[]);
create function public.tambah_tagihan(
  p_token text, p_nama text, p_total bigint, p_info text,
  p_token_teman text, p_hash_kelola text, p_bukti text[]
) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token);
  v_nama text := public.bersihkan(p_nama);
  v_orang uuid;
  v_tagihan uuid;
  v_baru boolean := false;
begin
  select o.id into v_orang from public.orang o
    where o.tongkrongan_id = v_tongkrongan and lower(o.nama) = lower(v_nama);
  if v_orang is null then
    if (select count(*) from public.orang o where o.tongkrongan_id = v_tongkrongan) >= 200 then
      raise exception 'terlalu banyak orang' using errcode = 'MR422';
    end if;
    insert into public.orang (id, tongkrongan_id, nama)
      values (gen_random_uuid(), v_tongkrongan, v_nama) returning id into v_orang;
  end if;

  if not public.terbukti_pembayar(v_tongkrongan, v_orang, p_bukti) then
    -- Pembayar lama yang linknya dimatikan migration ini juga ditolak. Kalau
    -- tidak, siapa pun bisa mengambil alih namanya.
    if exists (select 1 from public.orang o where o.id = v_orang and o.hash_kelola is not null)
      or exists (select 1 from public.tagihan t where t.tongkrongan_id = v_tongkrongan and t.pembayar_id = v_orang) then
      raise exception 'belum terbukti' using errcode = 'MR403';
    end if;
    update public.orang set hash_kelola = p_hash_kelola where id = v_orang;
    v_baru := true;
  end if;

  insert into public.tagihan (tongkrongan_id, pembayar_id, total_dibayar, info_bayar, token_teman)
    values (v_tongkrongan, v_orang, p_total, btrim(p_info), p_token_teman)
    returning id into v_tagihan;
  insert into public.tagihan_orang (tagihan_id, orang_id) values (v_tagihan, v_orang);
  insert into public.tagihan_menu (id, tagihan_id, nama, harga)
    select gen_random_uuid(), v_tagihan, m.nama, m.harga from public.menu m
    where m.tongkrongan_id = v_tongkrongan order by m.urutan limit 100;
  perform public.umumkan(v_tongkrongan);
  return jsonb_build_object('pembayarId', v_orang, 'kelolaBaru', v_baru);
end $$;

-- Hanya membaca. Dipakai layar "Aktifkan di HP ini" untuk menampilkan nama.
drop function public.akses_dari_kelola(text);
create function public.akses_dari_kelola(p_hash_kelola text) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'orangId', o.id, 'pembayar', o.nama, 'tongkrongan', g.token, 'namaTongkrongan', g.nama
  )
  from public.orang o join public.tongkrongan g on g.id = o.tongkrongan_id
  where o.hash_kelola = p_hash_kelola
$$;

create or replace function public.isi_tagihan(t public.tagihan) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'hashKelola', (select o.hash_kelola from public.orang o where o.id = t.pembayar_id),
    'totalDibayar', t.total_dibayar,
    'infoBayar', t.info_bayar,
    'pembayarId', t.pembayar_id,
    'cara', case
      when t.cara is null then null
      when t.cara = 'dibebankan' then jsonb_build_object('cara', t.cara, 'orangId', t.cara_orang_id)
      else jsonb_build_object('cara', t.cara)
    end,
    'orang', (
      select jsonb_agg(jsonb_build_object(
        'id', o.id,
        'nama', o.nama,
        'ditandai', r.ditandai,
        'dikonfirmasi', r.dikonfirmasi,
        'lewatSaldo', coalesce((
          select sum(d.nominal) from public.pelunasan_rincian d
          join public.pelunasan p on p.id = d.pelunasan_id
          where d.tagihan_id = t.id and d.orang_id = o.id and p.dikonfirmasi is not null
        ), 0),
        'isi', coalesce((
          select jsonb_object_agg(p.menu_id, p.jumlah) from public.pesanan p
          where p.tagihan_id = t.id and p.orang_id = o.id and p.jumlah > 0
        ), '{}'::jsonb)
      ) order by r.urutan)
      from public.tagihan_orang r join public.orang o on o.id = r.orang_id
      where r.tagihan_id = t.id
    ),
    'menu', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'nama', m.nama, 'harga', m.harga) order by m.urutan)
      from public.tagihan_menu m where m.tagihan_id = t.id
    ), '[]'::jsonb)
  )
$$;

-- 2. Mengganti link yang bocor.

create function public.ganti_kelola(p_token text, p_orang uuid, p_bukti text[], p_hash_baru text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token);
begin
  if not public.terbukti_pembayar(v_tongkrongan, p_orang, p_bukti) then
    raise exception 'bukan pemilik' using errcode = 'MR403';
  end if;
  update public.orang set hash_kelola = p_hash_baru where id = p_orang;
  perform public.umumkan(v_tongkrongan);
end $$;

-- Link teman ikut diganti karena semuanya terlihat dari halaman tongkrongan.
create function public.ganti_link_tongkrongan(p_token text, p_bukti text[], p_token_baru text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token);
begin
  if not exists (
    select 1 from public.orang o
    where o.tongkrongan_id = v_tongkrongan and o.hash_kelola = any (p_bukti)
  ) then
    raise exception 'bukan pengelola' using errcode = 'MR403';
  end if;
  -- Layar yang masih memakai link lama diberi tahu dulu, baru kanalnya diganti.
  perform public.umumkan(v_tongkrongan);
  update public.tongkrongan set token = p_token_baru, kanal = gen_random_uuid() where id = v_tongkrongan;
  update public.tagihan
    set token_teman = translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_')
    where tongkrongan_id = v_tongkrongan;
end $$;

-- 3. Saldo impas: nominal 0, ditutup setelah kedua pihak setuju.

alter table public.pelunasan
  add column setuju_dari timestamptz,
  add column setuju_ke timestamptz,
  drop constraint pelunasan_nominal_check,
  add constraint pelunasan_nominal_check check (nominal >= 0),
  add constraint pelunasan_impas_check check (
    nominal > 0 or dikonfirmasi is null or (setuju_dari is not null and setuju_ke is not null)
  );

create or replace function public.baca_tongkrongan(p_token text) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'versi', g.versi,
    'kanal', g.kanal,
    'nama', g.nama,
    'orang', (
      select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'nama', o.nama) order by lower(o.nama)), '[]'::jsonb)
      from public.orang o where o.tongkrongan_id = g.id
    ),
    'pengelola', (
      select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'hashKelola', o.hash_kelola)), '[]'::jsonb)
      from public.orang o where o.tongkrongan_id = g.id and o.hash_kelola is not null
    ),
    'tagihan', (
      select coalesce(jsonb_agg(public.isi_tagihan(t) || jsonb_build_object(
        'id', t.id, 'token', t.token_teman, 'dibuat', t.dibuat
      ) order by t.dibuat, t.id), '[]'::jsonb)
      from public.tagihan t where t.tongkrongan_id = g.id
    ),
    'pelunasan', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id,
        'dari', p.dari_id,
        'ke', p.ke_id,
        'nominal', p.nominal,
        'dikonfirmasi', p.dikonfirmasi,
        'setujuDari', p.setuju_dari is not null,
        'setujuKe', p.setuju_ke is not null,
        'rincian', (
          select jsonb_agg(jsonb_build_object(
            'tagihanId', d.tagihan_id, 'dari', d.orang_id, 'ke', t.pembayar_id, 'nominal', d.nominal
          ) order by t.dibuat, t.id)
          from public.pelunasan_rincian d join public.tagihan t on t.id = d.tagihan_id
          where d.pelunasan_id = p.id
        )
      ) order by p.dikonfirmasi desc nulls first), '[]'::jsonb)
      from public.pelunasan p where p.tongkrongan_id = g.id
    )
  )
  from public.tongkrongan g where g.token = p_token
$$;

-- Persetujuan pertama mencatat rinciannya, yang kedua menutup. Kalau rinciannya
-- sudah berbeda, persetujuan lama dibuang dan dimulai lagi dari pihak ini.
create function public.setujui_impas(
  p_token text, p_orang uuid, p_lawan uuid, p_bukti text[], p_rincian jsonb, p_versi bigint
) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token, p_versi);
  v_lama public.pelunasan;
  v_sama boolean;
begin
  if not public.terbukti_pembayar(v_tongkrongan, p_orang, p_bukti) then
    raise exception 'bukan pihak yang setuju' using errcode = 'MR403';
  end if;
  select * into v_lama from public.pelunasan p
    where p.tongkrongan_id = v_tongkrongan and p.dikonfirmasi is null
      and least(p.dari_id, p.ke_id) = least(p_orang, p_lawan)
      and greatest(p.dari_id, p.ke_id) = greatest(p_orang, p_lawan);

  if v_lama.id is not null then
    select v_lama.nominal = 0 and not exists (
      select 1
      from (
        select d.tagihan_id, d.orang_id, d.nominal
        from public.pelunasan_rincian d where d.pelunasan_id = v_lama.id
      ) a
      full join (
        select r."tagihanId" as tagihan_id, r.dari as orang_id, r.nominal
        from jsonb_to_recordset(p_rincian) as r("tagihanId" uuid, dari uuid, nominal bigint)
      ) b using (tagihan_id, orang_id, nominal)
      where a is null or b is null
    ) into v_sama;
    if not v_sama then
      delete from public.pelunasan where id = v_lama.id;
      v_lama := null;
    end if;
  end if;

  if v_lama.id is null then
    insert into public.pelunasan (tongkrongan_id, dari_id, ke_id, nominal, setuju_dari)
      values (v_tongkrongan, p_orang, p_lawan, 0, now()) returning * into v_lama;
    insert into public.pelunasan_rincian (pelunasan_id, tagihan_id, orang_id, nominal)
      select v_lama.id, t.id, r.dari, r.nominal
      from jsonb_to_recordset(p_rincian) as r("tagihanId" uuid, dari uuid, nominal bigint)
      join public.tagihan t on t.id = r."tagihanId" and t.tongkrongan_id = v_tongkrongan;
  else
    update public.pelunasan p set
      setuju_dari = case when p.dari_id = p_orang then coalesce(p.setuju_dari, now()) else p.setuju_dari end,
      setuju_ke = case when p.ke_id = p_orang then coalesce(p.setuju_ke, now()) else p.setuju_ke end
      where p.id = v_lama.id;
    update public.pelunasan p set dikonfirmasi = now()
      where p.id = v_lama.id and p.setuju_dari is not null and p.setuju_ke is not null;
  end if;
  perform public.umumkan(v_tongkrongan);
  return public.baca_tongkrongan(p_token);
end $$;

-- Impas tidak bisa ditutup lewat konfirmasi satu pihak.
create or replace function public.konfirmasi_saldo(p_token text, p_id uuid, p_bukti text[], p_versi bigint) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token, p_versi);
  v_ke uuid;
begin
  select p.ke_id into v_ke from public.pelunasan p
    where p.id = p_id and p.tongkrongan_id = v_tongkrongan and p.dikonfirmasi is null and p.nominal > 0;
  if v_ke is null then
    raise exception 'tanda sudah berubah' using errcode = 'MR412';
  end if;
  if not public.terbukti_pembayar(v_tongkrongan, v_ke, p_bukti) then
    raise exception 'bukan penerima' using errcode = 'MR403';
  end if;
  update public.pelunasan set dikonfirmasi = now() where id = p_id;
  perform public.umumkan(v_tongkrongan);
  return public.baca_tongkrongan(p_token);
end $$;

-- Persetujuan impas hanya bisa dibatalkan oleh salah satu pihaknya.
drop function public.batalkan_saldo(text, uuid);
create function public.batalkan_saldo(p_token text, p_id uuid, p_bukti text[]) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token);
  v_lama public.pelunasan;
begin
  select * into v_lama from public.pelunasan p
    where p.id = p_id and p.tongkrongan_id = v_tongkrongan and p.dikonfirmasi is null;
  if v_lama.id is not null then
    if v_lama.nominal = 0
      and not public.terbukti_pembayar(v_tongkrongan, v_lama.dari_id, p_bukti)
      and not public.terbukti_pembayar(v_tongkrongan, v_lama.ke_id, p_bukti) then
      raise exception 'bukan pihaknya' using errcode = 'MR403';
    end if;
    delete from public.pelunasan where id = v_lama.id;
    perform public.umumkan(v_tongkrongan);
  end if;
  return public.baca_tongkrongan(p_token);
end $$;

-- 4. Fungsi baru ikut tertutup untuk publik.

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
