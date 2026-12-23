-- Banyak tagihan dalam satu tongkrongan, dan pelunasan saldo antar dua orang.
-- Pelunasan dicatat terpisah: tagihan, pesanan, dan status bayar tidak diubah.
-- Kode kesalahan baru: MR423 tagihan sudah masuk pelunasan saldo.

create table public.pelunasan (
  id uuid primary key default gen_random_uuid(),
  tongkrongan_id uuid not null references public.tongkrongan on delete cascade,
  dari_id uuid not null,
  ke_id uuid not null,
  nominal bigint not null check (nominal > 0),
  -- Kosong selama menunggu konfirmasi penerima.
  dikonfirmasi timestamptz,
  dibuat timestamptz not null default now(),
  check (dari_id <> ke_id),
  foreign key (tongkrongan_id, dari_id) references public.orang (tongkrongan_id, id),
  foreign key (tongkrongan_id, ke_id) references public.orang (tongkrongan_id, id)
);
create index pelunasan_tongkrongan on public.pelunasan (tongkrongan_id);
create unique index pelunasan_menunggu_unik
  on public.pelunasan (tongkrongan_id, least(dari_id, ke_id), greatest(dari_id, ke_id))
  where dikonfirmasi is null;

-- Utang asal dari kedua arah saat saldo ditandai. Tanpa "on delete cascade" ke
-- tagihan, jadi tagihan yang sudah masuk pelunasan tidak bisa hilang.
create table public.pelunasan_rincian (
  pelunasan_id uuid not null references public.pelunasan on delete cascade,
  tagihan_id uuid not null,
  orang_id uuid not null,
  nominal bigint not null check (nominal > 0),
  primary key (pelunasan_id, tagihan_id, orang_id),
  foreign key (tagihan_id, orang_id) references public.tagihan_orang (tagihan_id, orang_id)
);
create index pelunasan_rincian_tagihan on public.pelunasan_rincian (tagihan_id, orang_id);

create function public.isi_tagihan(t public.tagihan) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'hashKelola', t.hash_kelola,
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

create or replace function public.baca_tagihan(p_token text) returns jsonb
language sql stable set search_path = ''
as $$
  select public.isi_tagihan(t) || jsonb_build_object(
    'versi', g.versi,
    'kanal', g.kanal,
    -- Anggota tongkrongan yang belum ada di tagihan ini, supaya tinggal pilih.
    'kenalan', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'nama', o.nama) order by lower(o.nama))
      from public.orang o
      where o.tongkrongan_id = g.id and not exists (
        select 1 from public.tagihan_orang r where r.tagihan_id = t.id and r.orang_id = o.id
      )
    ), '[]'::jsonb)
  )
  from public.tagihan t join public.tongkrongan g on g.id = t.tongkrongan_id
  where t.token_teman = p_token
$$;

create function public.baca_tongkrongan(p_token text) returns jsonb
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

create function public.kunci_tongkrongan(p_token text, p_versi bigint default null) returns uuid
language plpgsql set search_path = ''
as $$
declare
  v_id uuid;
  v_versi bigint;
begin
  select g.id, g.versi into v_id, v_versi from public.tongkrongan g where g.token = p_token for update;
  if v_id is null then
    raise exception 'tongkrongan tidak ada' using errcode = 'MR404';
  end if;
  if p_versi is not null and p_versi <> v_versi then
    raise exception 'data sudah berubah' using errcode = 'MR412';
  end if;
  return v_id;
end $$;

-- Tagihan berikutnya di tongkrongan yang sama, dengan menu langganan terbaru.
-- Nama yang pernah jadi pembayar wajib dibuktikan dengan link kelolanya yang
-- lama. Tanpa ini, orang lain bisa membuat tagihan atas nama itu lalu memakai
-- link kelolanya untuk mengonfirmasi pelunasan.
create function public.tambah_tagihan(
  p_token text, p_nama text, p_total bigint, p_info text,
  p_token_teman text, p_hash_kelola text, p_bukti text[]
) returns uuid
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token);
  v_nama text := public.bersihkan(p_nama);
  v_orang uuid;
  v_tagihan uuid;
begin
  select o.id into v_orang from public.orang o
    where o.tongkrongan_id = v_tongkrongan and lower(o.nama) = lower(v_nama);
  if v_orang is null then
    if (select count(*) from public.orang o where o.tongkrongan_id = v_tongkrongan) >= 200 then
      raise exception 'terlalu banyak orang' using errcode = 'MR422';
    end if;
    insert into public.orang (id, tongkrongan_id, nama)
      values (gen_random_uuid(), v_tongkrongan, v_nama) returning id into v_orang;
  elsif exists (select 1 from public.tagihan t where t.tongkrongan_id = v_tongkrongan and t.pembayar_id = v_orang)
    and not public.terbukti_pembayar(v_tongkrongan, v_orang, p_bukti) then
    raise exception 'belum terbukti' using errcode = 'MR403';
  end if;

  insert into public.tagihan (tongkrongan_id, pembayar_id, total_dibayar, info_bayar, token_teman, hash_kelola)
    values (v_tongkrongan, v_orang, p_total, btrim(p_info), p_token_teman, p_hash_kelola)
    returning id into v_tagihan;
  insert into public.tagihan_orang (tagihan_id, orang_id) values (v_tagihan, v_orang);
  insert into public.tagihan_menu (id, tagihan_id, nama, harga)
    select gen_random_uuid(), v_tagihan, m.nama, m.harga from public.menu m
    where m.tongkrongan_id = v_tongkrongan order by m.urutan limit 100;
  perform public.umumkan(v_tongkrongan);
  return v_orang;
end $$;

create function public.terbukti_pembayar(p_tongkrongan uuid, p_orang uuid, p_bukti text[]) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1 from public.tagihan t
    where t.tongkrongan_id = p_tongkrongan and t.pembayar_id = p_orang and t.hash_kelola = any (p_bukti)
  )
$$;

-- Nama yang sudah ada di tongkrongan dipakai lagi, bukan ditolak.
create or replace function public.tambah_orang(p_token text, p_id uuid, p_nama text) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token);
  v_nama text := public.bersihkan(p_nama);
  v_orang uuid;
begin
  if (select count(*) from public.tagihan_orang r where r.tagihan_id = v_tagihan.id) >= 50 then
    raise exception 'terlalu banyak orang' using errcode = 'MR422';
  end if;
  select o.id into v_orang from public.orang o
    where o.tongkrongan_id = v_tagihan.tongkrongan_id and lower(o.nama) = lower(v_nama);
  if v_orang is null then
    if (select count(*) from public.orang o where o.tongkrongan_id = v_tagihan.tongkrongan_id) >= 200 then
      raise exception 'terlalu banyak orang' using errcode = 'MR422';
    end if;
    insert into public.orang (id, tongkrongan_id, nama)
      values (p_id, v_tagihan.tongkrongan_id, v_nama) returning id into v_orang;
  end if;
  insert into public.tagihan_orang (tagihan_id, orang_id) values (v_tagihan.id, v_orang);
  perform public.umumkan(v_tagihan.tongkrongan_id);
  return public.baca_tagihan(p_token);
exception when unique_violation then
  raise exception 'nama sudah ada' using errcode = 'MR409';
end $$;

-- Nominal dan rincian dihitung server dari data versi p_versi. Tanda lama untuk
-- pasangan yang sama diganti, karena angkanya sudah tidak berlaku.
create function public.tandai_saldo(
  p_token text, p_dari uuid, p_ke uuid, p_nominal bigint, p_rincian jsonb, p_versi bigint
) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token, p_versi);
  v_id uuid;
begin
  delete from public.pelunasan p
    where p.tongkrongan_id = v_tongkrongan and p.dikonfirmasi is null
      and least(p.dari_id, p.ke_id) = least(p_dari, p_ke)
      and greatest(p.dari_id, p.ke_id) = greatest(p_dari, p_ke);
  insert into public.pelunasan (tongkrongan_id, dari_id, ke_id, nominal)
    values (v_tongkrongan, p_dari, p_ke, p_nominal) returning id into v_id;
  insert into public.pelunasan_rincian (pelunasan_id, tagihan_id, orang_id, nominal)
    select v_id, t.id, r.dari, r.nominal
    from jsonb_to_recordset(p_rincian) as r("tagihanId" uuid, dari uuid, nominal bigint)
    join public.tagihan t on t.id = r."tagihanId" and t.tongkrongan_id = v_tongkrongan;
  perform public.umumkan(v_tongkrongan);
  return public.baca_tongkrongan(p_token);
end $$;

create function public.batalkan_saldo(p_token text, p_id uuid) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token);
begin
  delete from public.pelunasan p
    where p.id = p_id and p.tongkrongan_id = v_tongkrongan and p.dikonfirmasi is null;
  if found then
    perform public.umumkan(v_tongkrongan);
  end if;
  return public.baca_tongkrongan(p_token);
end $$;

-- Hanya penerima uang, dibuktikan dengan link kelola tagihan miliknya. Server
-- sudah mencocokkan saldonya di versi p_versi.
create function public.konfirmasi_saldo(p_token text, p_id uuid, p_bukti text[], p_versi bigint) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tongkrongan uuid := public.kunci_tongkrongan(p_token, p_versi);
  v_ke uuid;
begin
  select p.ke_id into v_ke from public.pelunasan p
    where p.id = p_id and p.tongkrongan_id = v_tongkrongan and p.dikonfirmasi is null;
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

create or replace function public.hapus_tagihan(p_token text, p_hash_kelola text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token, coalesce(p_hash_kelola, ''));
begin
  -- Saldo yang baru ditandai ikut batal, yang sudah dikonfirmasi tetap dijaga.
  delete from public.pelunasan p
    where p.dikonfirmasi is null and exists (
      select 1 from public.pelunasan_rincian d where d.pelunasan_id = p.id and d.tagihan_id = v_tagihan.id
    );
  if exists (select 1 from public.pelunasan_rincian d where d.tagihan_id = v_tagihan.id) then
    raise exception 'sudah masuk pelunasan' using errcode = 'MR423';
  end if;
  update public.tagihan set cara = null, cara_orang_id = null where id = v_tagihan.id;
  delete from public.tagihan where id = v_tagihan.id;
  perform public.umumkan(v_tagihan.tongkrongan_id);
end $$;

drop function public.token_dari_kelola(text);
create function public.akses_dari_kelola(p_hash_kelola text) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object('token', t.token_teman, 'tongkrongan', g.token, 'pembayarId', t.pembayar_id)
  from public.tagihan t join public.tongkrongan g on g.id = t.tongkrongan_id
  where t.hash_kelola = p_hash_kelola
$$;

alter table public.pelunasan enable row level security;
alter table public.pelunasan_rincian enable row level security;

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
