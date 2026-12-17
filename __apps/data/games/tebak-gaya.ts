/*
 * Words for Tebak Gaya (hold the phone on your forehead, friends act or describe).
 * One word per line per category. Edit freely: no real people, no religion.
 */

const RAW: Record<string, string> = {
  Hewan: `
Kucing
Anjing
Ayam
Bebek
Sapi
Kambing
Kuda
Gajah
Harimau
Singa
Monyet
Gorila
Jerapah
Zebra
Kanguru
Kelinci
Tikus
Ular
Buaya
Katak
Kura-kura
Komodo
Burung Hantu
Elang
Merak
Pinguin
Lumba-lumba
Hiu
Paus
Gurita
Kepiting
Udang
Ubur-ubur
Kupu-kupu
Lebah
Nyamuk
Semut
Kecoak
Laba-laba
Cicak
Kalajengking
Beruang
Panda
Unta
Badak
Kuda Nil
Rusa
Orangutan
Kelelawar
Ayam Jago
`,
  Profesi: `
Dokter
Perawat
Guru
Polisi
Tentara
Pilot
Pramugari
Masinis
Sopir Bus
Tukang Ojek
Petani
Nelayan
Koki
Pelayan Restoran
Kasir
Satpam
Tukang Parkir
Pemadam Kebakaran
Tukang Cukur
Penjahit
Montir
Tukang Kayu
Tukang Bangunan
Pelukis
Penyanyi
Penari
Pesulap
Badut
Fotografer
Wartawan
Pembawa Berita
Hakim
Atlet
Wasit
Kurir Paket
Dokter Gigi
Tukang Pijat
Penjual Bakso
Tukang Sapu Jalan
Astronaut
`,
  Kegiatan: `
Mandi
Gosok Gigi
Menyetrika
Mencuci Baju
Menyapu
Memasak
Makan Mi
Minum Kopi Panas
Tidur Mendengkur
Bangun Kesiangan
Naik Motor
Menyetir Mobil
Naik Sepeda
Main Layangan
Memancing
Berenang
Lari Pagi
Push Up
Yoga
Menari Jaipong
Joget Dangdut
Karaoke
Main Gitar
Main Drum
Foto Selfie
Live Streaming
Main Game di HP
Mengetik Cepat
Belanja di Pasar
Tawar-menawar
Antre Panjang
Terjebak Macet
Kehujanan
Kepanasan
Bersin
Cegukan
Menguap
Tersandung
Memanjat Pohon
Panjat Pinang
Balap Karung
Makan Kerupuk Tanpa Tangan
Main Petak Umpet
Lompat Tali
Berkemah
Mendaki Gunung
Menjahit
Memotong Rambut
Mengecat Tembok
Kerja Bakti
`,
  Makanan: `
Nasi Goreng
Mi Ayam
Bakso
Sate
Rendang
Soto
Gado-gado
Pecel Lele
Martabak
Pempek
Gudeg
Rawon
Nasi Padang
Bubur Ayam
Lontong Sayur
Ketoprak
Siomay
Batagor
Seblak
Cilok
Cireng
Tahu Bulat
Tempe Mendoan
Kerupuk
Rujak
Es Cendol
Es Teler
Es Kelapa Muda
Kopi Susu
Teh Manis
Jamu
Bakwan
Pisang Goreng
Klepon
Onde-onde
Serabi
Kue Lapis
Roti Bakar
Es Krim
Permen Karet
Popcorn
Pizza
Burger
Sushi
Durian
`,
  Benda: `
Payung
Kipas Angin
Kulkas
Mesin Cuci
Setrika
Sapu
Pel
Ember
Gayung
Sikat Gigi
Handuk
Bantal
Kasur
Selimut
Jam Weker
Kalender
Remote TV
Televisi
Radio
Laptop
Charger
Earphone
Kacamata
Topi
Helm
Sepatu
Sandal Jepit
Dompet
Kunci
Gembok
Gunting
Pensil
Penghapus
Penggaris
Buku Tulis
Tas Ransel
Koper
Payung Lipat
Lilin
Senter
Korek Api
Balon
Layang-layang
Kelereng
Bola
`,
  Olahraga: `
Sepak Bola
Bulu Tangkis
Bola Basket
Bola Voli
Tenis Meja
Tenis
Renang
Lari Maraton
Lompat Jauh
Lompat Tinggi
Angkat Besi
Tinju
Pencak Silat
Karate
Gulat
Panahan
Menembak
Golf
Bowling
Biliar
Selancar
Ski
Panjat Tebing
Bersepeda
Senam
Sepak Takraw
Futsal
Catur
Dayung
Balap Motor
`,
  "Cerita & Tokoh": `
Malin Kundang
Si Kancil
Timun Mas
Bawang Merah Bawang Putih
Sangkuriang
Roro Jonggrang
Lutung Kasarung
Keong Mas
Jaka Tarub
Si Pitung
Si Kabayan
Ande-Ande Lumut
Gatotkaca
Hanoman
Semar
Petruk
Si Unyil
Wiro Sableng
Lebai Malang
Putri Duyung
Kancil dan Buaya
Batu Menangis
Asal Usul Danau Toba
Cindelaras
`,
  "Film Indonesia": `
Laskar Pelangi
Ada Apa dengan Cinta?
Habibie & Ainun
Pengabdi Setan
Dilan 1990
KKN di Desa Penari
Warkop DKI Reborn
Gundala
The Raid
Petualangan Sherina
Keluarga Cemara
Agak Laen
Ngeri-Ngeri Sedap
Imperfect
Cek Toko Sebelah
Yowis Ben
Mencuri Raden Saleh
Miracle in Cell No. 7
5 cm
Negeri 5 Menara
Sang Pemimpi
Filosofi Kopi
Dua Garis Biru
Sabtu Bersama Bapak
Comic 8
Nanti Kita Cerita tentang Hari Ini
Sewu Dino
Perempuan Tanah Jahanam
Marlina si Pembunuh dalam Empat Babak
Si Doel the Movie
`,
};

export interface CharadeWord {
  id: number;
  category: string;
  word: string;
}

export const CHARADE_CATEGORIES = Object.keys(RAW);

export const CHARADE_WORDS: CharadeWord[] = Object.entries(RAW)
  .flatMap(([category, text]) =>
    text
      .trim()
      .split("\n")
      .map((w) => ({ category, word: w.trim() })),
  )
  .map((x, i) => ({ id: i + 1, ...x }));
