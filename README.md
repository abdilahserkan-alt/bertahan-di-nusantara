[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/abdilahserkan-alt/bertahan-di-nusantara/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/abdilahserkan-alt/bertahan-di-nusantara/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Bertahan di Nusantara

**Bertahan di Nusantara** adalah permainan survival 2D orisinal yang berjalan di peramban desktop, tanpa jaringan. Terdampar di Pulau Utama, kamu harus bertahan **7 hari, dengan 12 resep, melawan 5 ancaman, di antara 3 pulau** — sampai kapal penyelamat datang di fajar Hari ke-7.

## Fitur

- **Siklus siang/malam penuh** — matahari terbit dan terbenam, bulan dan bintang, suhu turun di malam hari, cahaya obor dan api unggun menembus gelap.
- **Health + hunger + energi** — lapar menggerogoti HP, makan buah memulihkan, api unggun menyembuhkan di malam hari.
- **Kumpul lalu bangun** — tebang kelapa dan pohon (kayu), pecah batu (batu), petik semak beri (makanan), potong bambu (serat); bangun api unggun, pondok, perangkap, tombak, dan obor.
- **5 ancaman** — babi hutan menyeruduk di siang hari, makhluk kabut merayap di malam hari (takut api), badai tropis merusak pondok, lapar, dan malam yang gelap.
- **Kartu pilihan "PILIH 1 DARI 3"** — tiap senja pilih 1 dari 3 upgrade: Kapak Baja, Tas Rotan, Sepatu Anyam, Jaring Ikan, Lentera Minyak, dan lainnya.
- **LAPORAN MALAM** — tiap fajar, laporan berangka: apa yang rusak, apa yang hilang, dan kenapa (ala "why it broke").
- **Peta Nusantara** — 3 pulau (Pulau Utama, Pulau Karang, Pulau Hutan), posisi kapal penyelamat yang makin dekat, dan progres 7 hari.
- **Cuaca tropis** — cerah, mendung, hujan, dan badai dengan hujan miring dan angin.
- **Suasana** — ombak beranimasi, awan melayang, partikel daun dan percikan api, bunyi synth WebAudio (tebang, bangun, serang, makan, malam).

## Cara bermain

Jalankan server lokal lalu buka http://localhost:8080:

```sh
node serve.ts
```

Klik / Spasi untuk mulai. Kumpulkan bahan, bangun api sebelum malam, pilih kartu tiap senja, dan bertahan sampai kapal datang.

## Tangkapan layar

Empat adegan deterministik di `shots.json` (dibuka dengan `?shot=<nama>&seed=1`):

1. `1-siang.jpg` — siang: menebang kelapa, 2 babi hutan, api + pondok, HUD padat
2. `2-pilih.jpg` — senja: kartu "PILIH 1 DARI 3" di atas api unggun dan pondok
3. `3-malam.jpg` — malam hujan: makhluk kabut + babi, cahaya obor, LAPORAN MALAM
4. `4-peta.jpg` — peta 3 pulau, kapal 12 km lagi, progres 7 hari

## Kontrol

| Tombol | Fungsi |
| ------ | ------ |
| WASD / panah | Bergerak |
| E (tahan) | Mengumpulkan dari titik kumpul terdekat |
| Klik titik kumpul | Petunjuk kumpul |
| Klik ancaman / Spasi | Menyerang |
| 1–5 | Bangun (api, pondok, tombak, obor, perangkap) |
| F | Makan (lapar +25, HP +5) |
| C | Kartu pilihan |
| M | Peta pulau |
| H | Perbaiki pondok (5 kayu) |
| P | Jeda |
| R | Main lagi (setelah kalah/menang) |

## Struktur kode

- `game/index.html` — halaman dan kanvas
- `game/src/config.js` — tetapan dunia, resep, upgrade, tujuan hari, ancaman, pulau
- `game/src/random.js` — generator acak berbibit
- `game/src/audio.js` — bunyi synth WebAudio
- `game/src/world.js` — pulau, titik kumpul, bangunan, cuaca
- `game/src/entities.js` — pemain, babi hutan, makhluk kabut, partikel
- `game/src/craft.js` — resep bangun, kartu pilihan, upgrade
- `game/src/render.js` — gambar kanvas (langit, laut, pulau, HUD, panel, peta)
- `game/src/input.js` — keyboard dan mouse
- `game/src/shots.js` — adegan tangkapan layar deterministik
- `game/src/main.js` — loop permainan, siang/malam, lapar, kumpul, bangun, ancaman
- `main.ts` — program penyerahan (menulis dossier.json)
- `serve.ts` — server statis lokal
