/*
 * Cards for Kata Terlarang. One line per card: "Kata | terlarang 1, terlarang 2, terlarang 3, terlarang 4, terlarang 5".
 * Edit freely: keep exactly 5 forbidden words, no religion, nothing mean about groups of people.
 */

const RAW: Record<string, string> = {
  Makanan: `
Nasi Goreng | kecap, wajan, telur, sarapan, beras
Bakso | daging, bulat, kuah, mi, gerobak
Rendang | Padang, daging, santan, pedas, Minang
Sate | tusuk, kacang, bakar, ayam, kambing
Martabak | manis, telur, malam, cokelat, keju
Gado-gado | sayur, kacang, lontong, saus, kerupuk
Es Teh | manis, dingin, gelas, minum, warung
Kopi | hitam, kafein, pahit, cangkir, pagi
Mi Instan | rebus, bungkus, bumbu, murah, anak kos
Tempe | kedelai, goreng, tahu, murah, fermentasi
Kerupuk | renyah, udang, kaleng, nasi, garing
Durian | duri, bau, raja, buah, kuning
Sambal | cabai, pedas, ulek, terasi, merah
Bubur Ayam | sarapan, aduk, beras, lembek, cakwe
Pisang Goreng | tepung, minyak, buah, sore, kuning
Es Krim | dingin, cone, cokelat, vanila, meleleh
Roti Bakar | selai, panggang, cokelat, keju, malam
Soto | kuah, ayam, kunyit, mangkuk, koya
Pempek | Palembang, cuka, ikan, kapal selam, cuko
Gorengan | minyak, tahu, bakwan, pinggir jalan, tepung
Jamu | kunyit, pahit, sehat, gendong, tradisional
Kelapa Muda | pohon, air, pantai, hijau, segar
Mangga | buah, kuning, manis, pohon, muda
Semangka | merah, hijau, biji, buah, air
Cokelat | manis, kakao, batang, Valentine, susu
`,
  Benda: `
Payung | hujan, panas, lipat, basah, pegang
Kulkas | dingin, es, dapur, listrik, simpan
Sapu | lantai, debu, ijuk, bersih, pel
Bantal | tidur, kepala, kasur, empuk, guling
Kacamata | mata, lensa, minus, rabun, bingkai
Jam Dinding | waktu, jarum, detik, tembok, baterai
Cermin | wajah, kaca, pantul, bayangan, dandan
Remote TV | televisi, tombol, saluran, baterai, sofa
Charger | listrik, HP, baterai, kabel, colokan
Helm | kepala, motor, pengaman, ojek, tilang
Dompet | uang, saku, kartu, kulit, KTP
Kunci | pintu, gembok, rumah, buka, motor
Sendok | makan, garpu, nasi, logam, suap
Kipas Angin | panas, putar, listrik, angin, sejuk
Lilin | api, mati lampu, cahaya, meleleh, ulang tahun
Gunting | potong, kertas, tajam, rambut, kain
Selimut | dingin, tidur, tebal, kasur, hangat
Tas Sekolah | buku, punggung, murid, ransel, bawa
Tisu | lap, kertas, hidung, ingus, kotak
Senter | lampu, gelap, baterai, cahaya, malam
Kalender | tanggal, bulan, tahun, libur, merah
Sikat Gigi | pasta, mulut, pagi, bersih, odol
Ember | air, plastik, mandi, timba, cuci
Kompor | masak, api, gas, dapur, panci
Gitar | senar, musik, petik, nyanyi, kunci
`,
  Tempat: `
Pasar | belanja, pedagang, sayur, tawar, becek
Sekolah | guru, murid, kelas, belajar, seragam
Rumah Sakit | dokter, perawat, sakit, pasien, obat
Pantai | laut, pasir, ombak, berenang, matahari
Bandara | pesawat, terbang, tiket, landasan, koper
Stasiun | kereta, rel, tiket, peron, KRL
Bioskop | film, layar, popcorn, tiket, gelap
Perpustakaan | buku, baca, pinjam, sunyi, rak
Kebun Binatang | hewan, kandang, gajah, harimau, liburan
Kantor Pos | surat, kirim, perangko, paket, tukang pos
Warung | jual, kecil, kopi, jajan, utang
Kamar Mandi | air, sabun, mandi, gayung, kloset
Dapur | masak, kompor, piring, ibu, pisau
Kolam Renang | air, berenang, kaporit, basah, pelampung
Gunung | tinggi, daki, puncak, dingin, kabut
Mal | belanja, toko, eskalator, AC, jalan-jalan
Salon | rambut, potong, cat, cantik, keramas
Bengkel | motor, mobil, montir, oli, rusak
Terminal | bus, angkot, penumpang, berangkat, calo
Kos-kosan | kamar, sewa, mahasiswa, ibu kos, bulanan
`,
  Profesi: `
Dokter | sakit, obat, rumah sakit, stetoskop, pasien
Guru | sekolah, murid, mengajar, kelas, papan tulis
Polisi | tilang, penjahat, seragam, lalu lintas, tangkap
Pilot | pesawat, terbang, kokpit, bandara, kapten
Petani | sawah, padi, cangkul, desa, panen
Nelayan | ikan, laut, perahu, jaring, pancing
Koki | masak, dapur, restoran, topi, chef
Tukang Parkir | motor, peluit, uang, kendaraan, jaga
Pemadam Kebakaran | api, selang, air, sirene, merah
Satpam | jaga, pos, malam, keamanan, seragam
Ojek Online | motor, jaket, aplikasi, antar, penumpang
Wartawan | berita, tulis, koran, wawancara, liputan
Penyanyi | lagu, suara, panggung, mikrofon, konser
Dokter Gigi | gigi, bor, sakit, cabut, kawat
Tukang Cukur | rambut, potong, gunting, pangkas, kursi
Montir | bengkel, mesin, kunci, oli, perbaiki
Kurir | paket, antar, kirim, alamat, motor
Youtuber | video, konten, subscribe, kamera, viral
Hakim | sidang, palu, pengadilan, vonis, hukum
Arsitek | gedung, rancang, gambar, rumah, bangun
`,
  Hewan: `
Kucing | meong, bulu, tikus, ekor, peliharaan
Ayam | telur, kokok, pagi, ternak, goreng
Gajah | belalai, besar, gading, Lampung, abu-abu
Komodo | kadal, NTT, besar, pulau, langka
Nyamuk | gigit, darah, demam berdarah, malam, obat
Monyet | pisang, pohon, ekor, kebun binatang, lompat
Kambing | embek, sate, tanduk, rumput, susu
Ular | melata, bisa, panjang, desis, gigit
Ikan | air, sirip, renang, kolam, laut
Burung | terbang, sayap, sangkar, kicau, bulu
Kecoak | jijik, terbang, cokelat, kotor, sapu
Kupu-kupu | sayap, bunga, ulat, terbang, warna-warni
Semut | kecil, gula, barisan, gigit, merah
Sapi | susu, daging, moo, kandang, rumput
Buaya | sungai, gigi, besar, reptil, rawa
Kura-kura | tempurung, lambat, laut, penyu, cangkang
Lebah | madu, sengat, sarang, bunga, dengung
Jerapah | leher, panjang, tinggi, totol, Afrika
Pinguin | es, kutub, burung, jalan, hitam putih
Hiu | laut, gigi, sirip, ikan, bahaya
`,
  Kegiatan: `
Mudik | pulang, kampung, macet, libur, keluarga
Arisan | kumpul, uang, kocok, ibu-ibu, bulanan
Ronda | malam, jaga, kampung, kentongan, pos
Kerja Bakti | gotong royong, bersih, kampung, Minggu, warga
Karaoke | nyanyi, lagu, mikrofon, room, suara
Begadang | malam, tidur, larut, kopi, mengantuk
Nongkrong | kumpul, teman, kafe, ngobrol, santai
Belanja Online | aplikasi, paket, kurir, diskon, checkout
Diet | kurus, makan, berat badan, olahraga, gemuk
Mandi | air, sabun, kamar mandi, bersih, handuk
Upacara Bendera | Senin, sekolah, bendera, hormat, lapangan
Kemah | tenda, api unggun, alam, pramuka, malam
Lari Pagi | olahraga, jogging, sepatu, keringat, taman
Memasak | dapur, kompor, resep, wajan, bumbu
Mancing | ikan, kail, umpan, kolam, sabar
Piknik | tikar, makan, taman, keluarga, bekal
Wisuda | toga, kampus, lulus, foto, sarjana
Pernikahan | pengantin, nikah, kondangan, pelaminan, cincin
Ulang Tahun | kue, lilin, kado, umur, tiup
Tidur Siang | ngantuk, kasur, bantal, siang, istirahat
Main Game | HP, konsol, main, menang, level
Rapat | kantor, diskusi, meja, bos, presentasi
Antre | barisan, tunggu, nomor, panjang, sabar
Macet | jalan, kendaraan, lama, klakson, Jakarta
Banjir | hujan, air, Jakarta, rumah, genangan
Tawar-menawar | harga, pasar, murah, pembeli, penjual
Selfie | foto, HP, kamera depan, gaya, wajah
Lomba Tujuhbelasan | Agustus, kerupuk, karung, panjat pinang, merdeka
Kondangan | pernikahan, amplop, makan, undangan, baju
`,
  Hiburan: `
Sepak Bola | bola, gol, kiper, lapangan, tendang
Bulu Tangkis | raket, kok, net, smash, Indonesia
Catur | bidak, raja, ratu, skak, papan
Renang | air, kolam, gaya bebas, basah, kacamata
Pencak Silat | bela diri, jurus, pendekar, tradisional, tendang
Layang-layang | angin, benang, terbang, putus, langit
Kelereng | bulat, kaca, main, anak-anak, sentil
Petak Umpet | sembunyi, cari, hitung, jaga, anak-anak
Sepeda | roda, kayuh, rantai, gowes, rem
Basket | bola, ring, keranjang, lempar, NBA
Film Horor | hantu, takut, seram, bioskop, kaget
Konser | musik, panggung, penyanyi, tiket, penonton
Sinetron | televisi, episode, drama, ibu-ibu, malam
Kartun | animasi, anak-anak, televisi, gambar, lucu
Sulap | trik, pesulap, kartu, hilang, topi
Wayang | dalang, kulit, cerita, gamelan, Jawa
Dangdut | musik, goyang, kendang, penyanyi, joget
Podcast | ngobrol, suara, dengar, episode, mikrofon
Teka-teki | tebak, jawab, pertanyaan, pikir, silang
Tenis Meja | pingpong, bet, bola kecil, meja, net
`,
  Alam: `
Pelangi | warna, hujan, langit, tujuh, lengkung
Gempa Bumi | goyang, tanah, getar, Richter, bangunan
Gerhana | bulan, matahari, gelap, bayangan, langit
Petir | kilat, guntur, hujan, badai, listrik
Salju | dingin, putih, es, musim, turun
Matahari | panas, siang, terbit, terbenam, cahaya
Bulan | malam, purnama, langit, bintang, sabit
Gunung Meletus | lava, abu, api, erupsi, vulkanik
Hutan | pohon, lebat, hewan, hijau, tebang
Angin | tiup, kencang, udara, sepoi, layangan
Pulau | laut, dikelilingi, daratan, kepulauan, kecil
Sungai | air, mengalir, jembatan, ikan, hulu
Bintang Jatuh | langit, malam, harapan, meteor, cepat
Kabut | putih, pagi, tebal, dingin, embun
Air Terjun | tinggi, jatuh, air, deras, alam
`,
  Teknologi: `
Internet | online, jaringan, kuota, wifi, data
WiFi | internet, sinyal, password, router, nirkabel
Kuota | internet, paket, habis, data, pulsa
Laptop | komputer, ketik, layar, keyboard, portabel
Emoji | gambar, wajah, chat, senyum, ikon
Password | kata sandi, rahasia, login, lupa, akun
Baterai | HP, cas, habis, persen, daya
Kamera | foto, lensa, jepret, gambar, rekam
Grup Chat | pesan, anggota, keluarga, notifikasi, admin
Dompet Digital | aplikasi, saldo, bayar, isi ulang, QR
Lampu Merah | berhenti, jalan, hijau, kuning, lalu lintas
Jalan Tol | jalan, bayar, mobil, cepat, gerbang
Ambulans | sirene, sakit, rumah sakit, darurat, pasien
Kereta Api | rel, gerbong, stasiun, masinis, tiket
Kapal Laut | laut, pelabuhan, berlayar, nakhoda, tiket
Angkot | kendaraan, penumpang, sopir, ngetem, trayek
Becak | kayuh, roda tiga, penumpang, tukang, tradisional
Pesawat Kertas | lipat, terbang, lempar, kertas, mainan
Robot | mesin, besi, otomatis, canggih, manusia
`,
  Perasaan: `
Mengantuk | tidur, mata, menguap, lelah, malam
Lapar | makan, perut, keroncongan, kenyang, nasi
Rindu | kangen, jauh, ingat, sayang, ketemu
Malu | merah, wajah, sembunyi, tersipu, canggung
Galau | sedih, bingung, patah hati, gelisah, curhat
Gugup | takut, deg-degan, panggung, keringat, cemas
Bosan | jenuh, lama, menunggu, mengantuk, tidak ada kerjaan
Liburan | jalan-jalan, sekolah, pantai, cuti, santai
Gajian | uang, bulan, kerja, tanggal, transfer
Tanggal Tua | akhir bulan, uang, habis, gajian, hemat
Hoaks | palsu, berita, bohong, sebar, fakta
Mager | malas, gerak, rebahan, kasur, santai
Baper | perasaan, bawa, sensitif, galau, tersinggung
Kepo | penasaran, ingin tahu, urusan, tanya, gosip
Jomblo | sendiri, pacar, single, cinta, malam Minggu
`,
};

export interface TabooCard {
  id: number;
  category: string;
  word: string;
  taboo: string[];
}

export const TABOO_CATEGORIES = Object.keys(RAW);

export const TABOO_CARDS: TabooCard[] = Object.entries(RAW).flatMap(([category, text]) =>
  text
    .trim()
    .split("\n")
    .map((line) => {
      const [word, rest] = line.split("|").map((s) => s.trim());
      return { category, word, taboo: rest.split(",").map((s) => s.trim()) };
    }),
).map((c, i) => ({ id: i + 1, ...c }));
