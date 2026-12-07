[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Rahullpc/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Rahullpc/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Derbi Senja

Game sepak bola 2D lengkap di canvas: Garuda Senja (merah) melawan Elang
Pesisir (biru), 6 lawan 6 termasuk kiper, satu pertandingan 90 menit yang
dibaca dari jam di papan skor. Dribel, oper, tekel, tembak — dengan stamina
yang terkuras saat sprint, kiper yang melompat menyelamatkan tembakan,
penonton yang meledak saat gol, dan peluit panjang yang menutup laga.

## Cara bermain

- **WASD / panah** — gerakkan pemain terdekat dari bola (otomatis berganti).
- **Spasi** — oper ke rekan satu tim.
- **X** — tembak ke gawang lawan (tahan atas/bawah untuk membidik tiang jauh).
- **Shift** — sprint (menguras stamina; pulih saat tidak sprint).
- **Klik mouse** — oper ke arah klik; klik di dalam kotak penalti lawan untuk menembak.
- **P** — jeda, **M** — bisu, **R** — main lagi setelah peluit panjang.

## Aturan

- Gol hanya sah bila bola melewati garis gawang di antara tiang dan di bawah
  mistar; tembakan yang melambung berakhir dengan tendangan gawang.
- Bola keluar: lemparan ke dalam, tendangan sudut, atau tendangan gawang,
  tergantung siapa yang terakhir menyentuh bola.
- Babak pertama 45 menit, lalu babak kedua; di menit 90 wasit meniup peluit
  panjang dan panel hasil menampilkan pencetak gol serta pemain terbaik.
- Semua art digambar dari kode canvas dan semua suara disintesis WebAudio —
  tanpa file eksternal, tanpa request jaringan.

## Menjalankan

```sh
node serve.ts
# buka http://localhost:8080
```

## Screenshot

Screenshots di `screenshots/` adalah render asli dari kode game ini
(`?shot=start|play|goal|end`), masing-masing adegan dimainkan maju oleh
autopilot dari aturan yang sama dengan pertandingan sungguhan.
