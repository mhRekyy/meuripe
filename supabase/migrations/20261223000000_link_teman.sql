-- Tagihan yang dibuka lewat link. Semua akses lewat server Next.js memakai
-- service_role: RLS aktif tanpa policy, dan hak anon/authenticated dicabut.
-- Rumus uang tidak ada di sini, semuanya di src/lib/hitungan.ts.

create table public.tongkrongan (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 80),
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{32}$'),
  -- Nama kanal Realtime. Acak dan terpisah dari token, jadi tidak memberi akses.
  kanal uuid not null default gen_random_uuid(),
  versi bigint not null default 1,
  dibuat timestamptz not null default now()
);

create table public.orang (
  id uuid primary key,
  tongkrongan_id uuid not null references public.tongkrongan on delete cascade,
  nama text not null check (nama = btrim(nama) and char_length(nama) between 1 and 60),
  unique (tongkrongan_id, id)
);
create unique index orang_nama_unik on public.orang (tongkrongan_id, lower(nama));

-- Menu langganan: harga terbaru, dipakai untuk tagihan berikutnya.
create table public.menu (
  id uuid primary key default gen_random_uuid(),
  urutan bigint generated always as identity,
  tongkrongan_id uuid not null references public.tongkrongan on delete cascade,
  nama text not null check (nama = btrim(nama) and char_length(nama) between 1 and 60),
  harga bigint not null check (harga between 0 and 9999999999)
);
create unique index menu_nama_unik on public.menu (tongkrongan_id, lower(nama));

create table public.tagihan (
  id uuid primary key default gen_random_uuid(),
  tongkrongan_id uuid not null references public.tongkrongan on delete cascade,
  pembayar_id uuid not null,
  total_dibayar bigint not null check (total_dibayar between 1 and 9999999999),
  info_bayar text not null default '' check (char_length(info_bayar) <= 120),
  cara text check (cara in ('ditanggung-pembayar', 'dibagi-rata', 'dibebankan')),
  cara_orang_id uuid,
  token_teman text not null unique check (token_teman ~ '^[A-Za-z0-9_-]{32}$'),
  -- SHA-256 dari token kelola. Token aslinya tidak pernah disimpan.
  hash_kelola text not null unique check (hash_kelola ~ '^[0-9a-f]{64}$'),
  dibuat timestamptz not null default now(),
  foreign key (tongkrongan_id, pembayar_id) references public.orang (tongkrongan_id, id),
  check ((cara is not distinct from 'dibebankan') = (cara_orang_id is not null))
);
create index tagihan_tongkrongan on public.tagihan (tongkrongan_id);

create table public.tagihan_orang (
  tagihan_id uuid not null references public.tagihan on delete cascade,
  orang_id uuid not null references public.orang on delete cascade,
  urutan bigint generated always as identity,
  ditandai bigint not null default 0 check (ditandai >= 0),
  dikonfirmasi bigint not null default 0 check (dikonfirmasi >= 0),
  primary key (tagihan_id, orang_id)
);
alter table public.tagihan
  add foreign key (id, cara_orang_id) references public.tagihan_orang (tagihan_id, orang_id);

-- Salinan nama dan harga saat tagihan dibuat, supaya tagihan lama tidak ikut
-- berubah saat harga menu berubah.
create table public.tagihan_menu (
  id uuid primary key,
  urutan bigint generated always as identity,
  tagihan_id uuid not null references public.tagihan on delete cascade,
  nama text not null check (nama = btrim(nama) and char_length(nama) between 1 and 60),
  harga bigint not null check (harga between 0 and 9999999999),
  unique (tagihan_id, id)
);
create unique index tagihan_menu_unik on public.tagihan_menu (tagihan_id, lower(nama), harga);

create table public.pesanan (
  tagihan_id uuid not null,
  orang_id uuid not null,
  menu_id uuid not null,
  jumlah smallint not null check (jumlah between 0 and 99),
  primary key (tagihan_id, orang_id, menu_id),
  foreign key (tagihan_id, orang_id) references public.tagihan_orang on delete cascade,
  foreign key (tagihan_id, menu_id) references public.tagihan_menu (tagihan_id, id) on delete cascade
);

-- Kode kesalahan yang dikenali server:
--   MR404 tagihan atau isinya tidak ada, MR403 bukan pengelola,
--   MR409 nama sudah ada, MR412 data sudah berubah, MR422 melewati batas.

create function public.bersihkan(p_teks text) returns text
language sql immutable set search_path = ''
as $$ select btrim(regexp_replace(p_teks, '\s+', ' ', 'g')) $$;

create function public.baca_tagihan(p_token text) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'versi', g.versi,
    'kanal', g.kanal,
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
  from public.tagihan t join public.tongkrongan g on g.id = t.tongkrongan_id
  where t.token_teman = p_token
$$;

-- Mengunci tongkrongan dulu, supaya perubahan bersamaan berjalan bergantian.
create function public.kunci_tagihan(p_token text, p_hash_kelola text default null)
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
  if p_hash_kelola is not null and v_tagihan.hash_kelola <> p_hash_kelola then
    raise exception 'bukan pengelola' using errcode = 'MR403';
  end if;
  return v_tagihan;
end $$;

-- Menaikkan versi dan memberi tahu layar lain. Sinyalnya tidak membawa isi data.
create function public.umumkan(p_tongkrongan uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  v_versi bigint;
  v_kanal uuid;
begin
  update public.tongkrongan set versi = versi + 1 where id = p_tongkrongan
    returning versi, kanal into v_versi, v_kanal;
  perform realtime.send(jsonb_build_object('versi', v_versi), 'berubah', 'tongkrongan:' || v_kanal, false);
end $$;

create function public.buat_tagihan(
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
  insert into public.orang (id, tongkrongan_id, nama) values (v_orang, v_tongkrongan, v_nama);
  insert into public.tagihan (tongkrongan_id, pembayar_id, total_dibayar, info_bayar, token_teman, hash_kelola)
    values (v_tongkrongan, v_orang, p_total, btrim(p_info), p_token_teman, p_hash_kelola)
    returning id into v_tagihan;
  insert into public.tagihan_orang (tagihan_id, orang_id) values (v_tagihan, v_orang);
end $$;

-- Menerima perubahan (+1, -1), bukan jumlah akhir, jadi tidak saling menimpa.
create function public.ubah_jumlah(p_token text, p_orang uuid, p_menu uuid, p_beda int)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token);
begin
  insert into public.pesanan as p (tagihan_id, orang_id, menu_id, jumlah)
    values (v_tagihan.id, p_orang, p_menu, least(99, greatest(0, p_beda)))
    on conflict (tagihan_id, orang_id, menu_id)
    do update set jumlah = least(99, greatest(0, p.jumlah + p_beda));
  perform public.umumkan(v_tagihan.tongkrongan_id);
  return public.baca_tagihan(p_token);
exception when foreign_key_violation then
  raise exception 'orang atau menu tidak ada' using errcode = 'MR404';
end $$;

create function public.tambah_orang(p_token text, p_id uuid, p_nama text) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token);
  v_nama text := public.bersihkan(p_nama);
begin
  if (select count(*) from public.tagihan_orang r where r.tagihan_id = v_tagihan.id) >= 50 then
    raise exception 'terlalu banyak orang' using errcode = 'MR422';
  end if;
  if exists (select 1 from public.orang o where o.tongkrongan_id = v_tagihan.tongkrongan_id and lower(o.nama) = lower(v_nama)) then
    raise exception 'nama sudah ada' using errcode = 'MR409';
  end if;
  insert into public.orang (id, tongkrongan_id, nama) values (p_id, v_tagihan.tongkrongan_id, v_nama);
  insert into public.tagihan_orang (tagihan_id, orang_id) values (v_tagihan.id, p_id);
  perform public.umumkan(v_tagihan.tongkrongan_id);
  return public.baca_tagihan(p_token);
end $$;

-- Item baru masuk ke tagihan ini dan ke menu langganan, lalu dipesan satu.
create function public.tambah_menu(p_token text, p_id uuid, p_orang uuid, p_nama text, p_harga bigint)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token);
  v_nama text := public.bersihkan(p_nama);
  v_menu uuid;
begin
  -- Dua orang bisa menambah item yang sama bersamaan: pakai yang sudah ada.
  select m.id into v_menu from public.tagihan_menu m
    where m.tagihan_id = v_tagihan.id and lower(m.nama) = lower(v_nama) and m.harga = p_harga;
  if v_menu is null then
    if (select count(*) from public.tagihan_menu m where m.tagihan_id = v_tagihan.id) >= 100 then
      raise exception 'terlalu banyak item' using errcode = 'MR422';
    end if;
    insert into public.tagihan_menu (id, tagihan_id, nama, harga)
      values (p_id, v_tagihan.id, v_nama, p_harga) returning id into v_menu;
  end if;
  insert into public.menu as m (tongkrongan_id, nama, harga)
    values (v_tagihan.tongkrongan_id, v_nama, p_harga)
    on conflict (tongkrongan_id, lower(nama)) do update set harga = excluded.harga;
  return public.ubah_jumlah(p_token, p_orang, v_menu, 1);
end $$;

-- Nominal dihitung server dari data versi p_versi. Kalau data sudah berubah,
-- server membaca dan menghitung ulang.
create function public.tandai_ganti(p_token text, p_orang uuid, p_nominal bigint, p_versi bigint)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token);
begin
  if (select g.versi from public.tongkrongan g where g.id = v_tagihan.tongkrongan_id) <> p_versi then
    raise exception 'data sudah berubah' using errcode = 'MR412';
  end if;
  update public.tagihan_orang set ditandai = p_nominal
    where tagihan_id = v_tagihan.id and orang_id = p_orang and p_orang <> v_tagihan.pembayar_id;
  if not found then
    raise exception 'orang tidak ada' using errcode = 'MR404';
  end if;
  perform public.umumkan(v_tagihan.tongkrongan_id);
  return public.baca_tagihan(p_token);
end $$;

create function public.batalkan_tanda(p_token text, p_orang uuid) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token);
begin
  update public.tagihan_orang set ditandai = 0
    where tagihan_id = v_tagihan.id and orang_id = p_orang and ditandai > 0;
  if found then
    perform public.umumkan(v_tagihan.tongkrongan_id);
  end if;
  return public.baca_tagihan(p_token);
end $$;

-- Hanya nominal yang dilihat pembayar yang dikonfirmasi. Tap dua kali tidak
-- tercatat dua kali, karena tandanya sudah kembali ke 0.
create function public.konfirmasi_bayar(p_token text, p_hash_kelola text, p_orang uuid, p_nominal bigint)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token, coalesce(p_hash_kelola, ''));
begin
  update public.tagihan_orang set dikonfirmasi = dikonfirmasi + ditandai, ditandai = 0
    where tagihan_id = v_tagihan.id and orang_id = p_orang and ditandai = p_nominal and p_nominal > 0;
  if not found then
    raise exception 'tanda sudah berubah' using errcode = 'MR412';
  end if;
  perform public.umumkan(v_tagihan.tongkrongan_id);
  return public.baca_tagihan(p_token);
end $$;

create function public.pilih_cara(p_token text, p_hash_kelola text, p_cara text, p_orang uuid)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token, coalesce(p_hash_kelola, ''));
begin
  update public.tagihan set cara = p_cara, cara_orang_id = p_orang where id = v_tagihan.id;
  perform public.umumkan(v_tagihan.tongkrongan_id);
  return public.baca_tagihan(p_token);
exception when foreign_key_violation then
  raise exception 'orang tidak ada' using errcode = 'MR404';
end $$;

create function public.hapus_tagihan(p_token text, p_hash_kelola text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_tagihan public.tagihan := public.kunci_tagihan(p_token, coalesce(p_hash_kelola, ''));
begin
  update public.tagihan set cara = null, cara_orang_id = null where id = v_tagihan.id;
  delete from public.tagihan where id = v_tagihan.id;
  perform public.umumkan(v_tagihan.tongkrongan_id);
end $$;

create function public.token_dari_kelola(p_hash_kelola text) returns text
language sql stable set search_path = ''
as $$ select token_teman from public.tagihan where hash_kelola = p_hash_kelola $$;

-- Tutup semua akses publik, termasuk untuk tabel dan fungsi yang dibuat nanti.
alter table public.tongkrongan enable row level security;
alter table public.orang enable row level security;
alter table public.menu enable row level security;
alter table public.tagihan enable row level security;
alter table public.tagihan_orang enable row level security;
alter table public.tagihan_menu enable row level security;
alter table public.pesanan enable row level security;

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from public, anon, authenticated;
alter default privileges in schema public revoke all on sequences from public, anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
