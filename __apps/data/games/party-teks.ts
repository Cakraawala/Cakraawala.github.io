// Konten party game Batch 4 chunk A. Ditulis sendiri, santai, aman untuk tongkrongan dan keluarga.

const lines = (s: string) => s.trim().split("\n").map((l) => l.trim()).filter(Boolean);

// ── Misi Rahasia ───────────────────────────────────────────────────────
/** Ucapkan kata ini dengan wajar di obrolan. */
export const MISI_KATA = lines(`
kulkas
dinosaurus
pelangi
sandal jepit
kerupuk
astronot
gorila
kecap
mesin cuci
bajak laut
penguin
sendok
kalkulator
cicak
tukang parkir
kembang api
rendang
jerapah
gunung berapi
kapal selam
ubur-ubur
odol
remote TV
martabak
alien
bulu ketek
komodo
cilok
helikopter
mi instan
kaos kaki
terompet
tikus
balon
es teh
sapu lidi
koala
bakso
jemuran
batu bata
semut
setrika
durian
ninja
piramida
pinguin kaisar
kacamata hitam
lampu lalu lintas
kerbau
wifi tetangga
gorengan
tukang bakso
roket
kelinci
cokelat
tahu bulat
spageti
kipas angin
gajah
nasi padang
monyet
burung hantu
jamur
selimut
kentang
duyung
tetangga
sabun colek
bebek
cumi-cumi
traktor
kunci inggris
seblak
sepatu roda
lemari
kucing oren
kardus
bantal guling
naga
terasi
`);

/** Lakukan aksi ini tanpa ketahuan. */
export const MISI_AKSI = lines(`
Tos dengan dua orang berbeda.
Tanya jam ke dua orang berbeda.
Pegang hidungmu tiap kali tertawa, minimal tiga kali.
Pinjam barang seseorang lalu kembalikan.
Puji baju seseorang.
Ulangi kalimat terakhir orang lain persis, dua kali.
Bersin pura-pura satu kali.
Berdiri lalu duduk lagi tanpa alasan, dua kali.
Bikin satu orang mengangguk setuju denganmu tiga kali.
Sebut nama semua pemain dalam satu kalimat.
Garuk kepala tiap kali ditanya.
Bilang "oh gitu ya" tiga kali.
Tunjuk ke jendela atau pintu dan bilang kamu lihat sesuatu.
Tawarkan minum ke semua orang.
Ceritakan mimpi yang tidak pernah terjadi.
Silangkan tangan setiap kali orang lain bicara, selama satu menit.
Sebut angka 7 dalam tiga kalimat berbeda.
Ganti posisi duduk dua kali.
Minta seseorang memotretmu.
Bikin seseorang mengulang ucapannya karena kamu pura-pura tidak dengar.
Tanya "kamu udah makan?" ke dua orang.
Cerita tentang hewan peliharaan, asli atau karangan.
Pakai kata "secara teknis" dua kali.
Sentuh bahu tiga orang berbeda.
Nyanyikan satu baris lagu dengan pelan.
Mulai tiga kalimat dengan "jujur ya".
Bikin semua orang tertawa bersamaan sekali.
Tanya pendapat semua orang tentang satu makanan.
Panggil seseorang dengan nama yang salah, lalu minta maaf.
Kedipkan mata ke dua orang berbeda.
`);

/** Bikin orang lain yang mengucapkan kata ini. */
export const MISI_PANCING = lines(`
Bikin orang lain bilang "banjir".
Bikin orang lain bilang "Jakarta".
Bikin orang lain bilang "kucing".
Bikin orang lain menyebut nama hari.
Bikin orang lain menyebut warna biru.
Bikin orang lain bilang "nasi goreng".
Bikin orang lain menyebut angka di atas 100.
Bikin orang lain bilang "hujan".
Bikin orang lain menyebut nama artis siapa saja.
Bikin orang lain bilang "capek".
Bikin orang lain menyebut nama buah.
Bikin orang lain bilang "mantan".
Bikin orang lain menyebut nama kota di luar negeri.
Bikin orang lain bilang "gajian".
Bikin orang lain menyebut merek HP.
Bikin orang lain bilang "liburan".
Bikin orang lain menyanyi, satu baris pun cukup.
Bikin orang lain bilang "nggak tahu".
Bikin orang lain menyebut nama hewan laut.
Bikin orang lain bilang "kangen".
`);

// ── Tiga dalam Lima Detik ──────────────────────────────────────────────
/** Dibaca: "Sebutkan 3 ..." */
export const LIMA_DETIK = lines(`
merek mi instan
hewan berkaki empat
buah berwarna merah
nama provinsi di Sumatra
makanan dari kedelai
benda di dapur
olahraga pakai bola
alat musik tradisional
negara di Asia
warna pelangi
nama sungai di Indonesia
merek motor
sayuran hijau
hewan yang bisa terbang
jenis sambal
benda yang ada di tas sekolah
lagu anak-anak
pekerjaan pakai seragam
makanan khas Jawa
nama planet
hewan di kebun binatang
tokoh kartun
benda berbentuk bulat
minuman dingin
kota di Jawa Timur
jenis kue basah
merek sepatu
benda yang ada di kamar mandi
hewan yang hidup di air
nama pulau di Indonesia
mata pelajaran sekolah
benda berwarna kuning
gorengan
aplikasi di HP
jenis ikan
alat transportasi
makanan pedas
hewan berbulu
bumbu dapur
nama bulan berakhiran -ber
anggota tubuh di kepala
benda di ruang tamu
jenis roti
permainan tradisional
cabang olahraga air
nama hari libur nasional
merek minuman
hewan peliharaan
benda tajam
jenis bunga
makanan penutup
lagu daerah
alat tulis
pekerjaan di rumah sakit
hal yang bikin bete
jenis kopi
benda yang bisa dilipat
negara di Eropa
benda di mobil
camilan anak 90-an
kata yang berawalan huruf Z
makanan pakai santan
benda yang mengeluarkan suara
hewan berwarna hitam
hal yang dibawa ke pantai
jenis sepatu
buah tropis
jajanan sekolah
nama tari tradisional
kota di Sulawesi
benda berbahan kayu
alasan telat datang
benda yang ada di dompet
hewan yang bertelur
jenis pohon
makanan berkuah
benda yang pakai baterai
pekerjaan di bandara
hal yang dilakukan saat bosan
kata yang berima dengan "batu"
nama superhero
nama gunung di Indonesia
benda yang dingin
merek mobil
nama hewan dalam bahasa Inggris
lauk untuk nasi
benda berwarna hijau
kegiatan di hari Minggu
alat di bengkel
alasan tidak bisa ikut acara
bahan membuat kue
jenis topi
emoji yang sering dipakai
hal yang ada di pasar
benda yang licin
cara menyapa orang
jenis keripik
hewan yang lucu
pekerjaan di kantor
benda yang bisa dimakan mentah
merek pasta gigi
nama makanan dari telur
benda yang ada di langit
kota dengan nama dua kata
hal yang ditakuti anak kecil
nama artis Indonesia
benda di meja makan
`);

// ── Ranking Buta ───────────────────────────────────────────────────────
/** Tema lalu 5 pilihan. Urutan munculnya diacak saat main. */
export const RANKING = lines(`
Makanan pinggir jalan | Martabak | Sate | Seblak | Cilok | Nasi goreng
Lauk nasi | Rendang | Ayam goreng | Telur ceplok | Tempe | Ikan bakar
Hewan peliharaan | Kucing | Anjing | Kelinci | Ikan | Burung
Liburan | Pantai | Gunung | Mal | Rebahan di rumah | Kota baru
Minuman | Es teh | Kopi | Jus jeruk | Susu cokelat | Air putih
Superpower | Terbang | Menghilang | Baca pikiran | Teleportasi | Berhenti waktu
Gorengan | Bakwan | Tahu isi | Pisang goreng | Tempe mendoan | Risol
Kerjaan rumah | Cuci piring | Nyapu | Setrika | Cuci baju | Buang sampah
Jajanan sekolah | Cilok | Telur gulung | Es lilin | Cimol | Batagor
Mata pelajaran | Matematika | Olahraga | Bahasa Indonesia | Seni | Sejarah
Transportasi | Motor | Mobil | Kereta | Pesawat | Kapal
Musim | Musim hujan | Musim kemarau | Musim durian | Musim mangga | Musim liburan
Waktu tidur | Jam 9 malam | Jam 11 malam | Jam 1 pagi | Jam 3 pagi | Habis subuh
Camilan | Keripik | Cokelat | Kacang | Biskuit | Permen
Buah | Mangga | Durian | Apel | Semangka | Pisang
Aplikasi di HP | Chat | Video pendek | Peta | Ojek online | Kalkulator
Sarapan | Bubur ayam | Nasi uduk | Roti | Lontong sayur | Tidak sarapan
Kebiasaan buruk | Telat | Rebahan terus | Lupa balas chat | Ngemil malam | Begadang
Hewan liar | Harimau | Gajah | Komodo | Orang utan | Elang
Cara ngabisin gajian | Makan enak | Belanja baju | Ditabung | Jalan-jalan | Bayar utang
Rasa es krim | Cokelat | Vanila | Stroberi | Durian | Matcha
Kegiatan akhir pekan | Tidur | Main game | Kumpul teman | Olahraga | Nonton film
Tempat kencan | Kafe | Bioskop | Taman | Pasar malam | Makan di rumah
Hal di sekolah | Upacara | Istirahat | Ulangan | Pulang cepat | Study tour
Bumbu | Bawang putih | Cabai | Kecap | Garam | Micin
Pekerjaan impian | Pilot | Dokter | Youtuber | Chef | Atlet
Suara | Hujan di genteng | Ombak | Kucing mendengkur | Tawa bayi | Gorengan digoreng
Mi | Mi goreng | Mi ayam | Mi kuah | Bakmi | Mi instan tengah malam
Barang wajib dibawa | HP | Dompet | Charger | Kunci | Payung
Olahraga | Sepak bola | Bulu tangkis | Basket | Renang | Lari
Momen paling bikin malu | Salah panggil nama | Kepleset di depan umum | Chat salah kirim | Lupa resleting | Nyanyi kencang pakai headset
Makanan Padang | Rendang | Ayam pop | Gulai tunjang | Dendeng balado | Telur dadar
Warna | Merah | Biru | Hitam | Hijau | Kuning
Hadiah ulang tahun | Uang | Makanan | Baju | Gadget | Surat tulisan tangan
Kerupuk | Kerupuk udang | Kerupuk kulit | Kerupuk putih | Emping | Kerupuk bawang
Cara bangun pagi | Alarm | Dibangunin ibu | Cahaya matahari | Lapar | Kebelet
Tempat nongkrong | Warkop | Kafe | Angkringan | Rumah teman | Minimarket
Film | Horor | Komedi | Romantis | Aksi | Animasi
Teman jalan | Yang selalu telat | Yang tukang foto | Yang pelit | Yang banyak cerita | Yang tidur di jalan
Ojek online pesan | Makanan | Antar barang | Ojek | Mobil | Belanja
Penyakit ringan | Pilek | Sakit gigi | Sariawan | Panu | Cegukan
Sambal | Sambal terasi | Sambal matah | Sambal ijo | Sambal bawang | Sambal kecap
Kendaraan umum | Angkot | Bus | Kereta | Bajaj | Becak
Rasa keripik | Balado | Original | Keju | Rumput laut | Barbeque
Sifat teman | Lucu | Jujur | Royal | Setia | Pintar
Nasi | Nasi goreng | Nasi uduk | Nasi kuning | Nasi liwet | Nasi putih hangat
Jam sibuk | Senin pagi | Jumat sore | Malam minggu | Tanggal muda | Tanggal tua
Lagu untuk karaoke | Dangdut | Pop galau | Lagu 90-an | Lagu anak-anak | Rock
Kue lebaran | Nastar | Kastengel | Putri salju | Lidah kucing | Kue kacang
`);

// ── Lanjutkan Kalimat ──────────────────────────────────────────────────
/** "___" diganti jawaban pemain. */
export const KALIMAT = lines(`
Alasan paling aneh untuk telat masuk kerja: ___
Kalau kucing bisa ngomong, kalimat pertamanya: ___
Hal yang tidak boleh kamu bilang saat ketemu calon mertua: ___
Nama yang cocok untuk warung makan di pinggir jalan: ___
Isi grup WhatsApp keluarga minggu ini: ___
Judul film horor Indonesia berikutnya: ___
Hadiah terburuk untuk ulang tahun pacar: ___
Bunyi pengumuman di stasiun yang bikin panik: ___
Hal yang dipikirkan nasi goreng sebelum dimakan: ___
Caption foto liburan yang terlalu jujur: ___
Fitur baru aplikasi ojek online yang tidak dibutuhkan: ___
Hal pertama yang dilakukan alien saat mendarat di Indonesia: ___
Nama jurus rahasia emak-emak: ___
Pesan yang ditulis di bungkus gorengan: ___
Kalimat motivasi yang malah bikin malas: ___
Hal yang paling sering dicari tengah malam: ___
Kalau sandal jepit bisa protes, dia akan bilang: ___
Mata pelajaran baru di sekolah tahun depan: ___
Jawaban terbaik saat ditanya "kapan nikah?": ___
Hal yang tidak boleh dibawa ke kondangan: ___
Isi surat dari masa depan untuk dirimu sekarang: ___
Nama band yang personelnya semua bapak-bapak: ___
Alasan kenapa tukang bakso selalu lewat saat hujan: ___
Lomba tujuh belasan yang seharusnya ada: ___
Hal yang dibisikkan bantal tiap malam: ___
Rahasia di balik enaknya mi instan tengah malam: ___
Nama grup arisan yang paling berbahaya: ___
Tulisan di belakang truk yang paling bijak: ___
Kalimat yang bikin satpam kompleks curiga: ___
Hal yang dilakukan superhero saat libur: ___
Isi kotak hitam yang ditemukan di bawah kasur: ___
Nama varian rasa keripik terbaru: ___
Hal terakhir yang kamu cari di Google sebelum tidur: ___
Kalau rumah kita bisa ngomong, dia akan protes soal: ___
Pengumuman paling mengejutkan di grup kelas: ___
Hal yang tidak kamu sangka ada di dalam kulkas: ___
Cara paling dramatis untuk keluar dari grup chat: ___
Nama hewan peliharaan untuk orang yang sangat sibuk: ___
Alasan tidak membalas chat selama tiga hari: ___
Barang yang selalu hilang tepat saat dibutuhkan: ___
Kalimat yang diucapkan cicak di dinding: ___
Promo minimarket yang paling tidak masuk akal: ___
Hal yang membuat ibu-ibu kompleks bersatu: ___
Judul skripsi yang pasti langsung diterima: ___
Nama makanan baru dari gabungan dua makanan: ___
Hal yang tidak boleh dilakukan saat wawancara kerja: ___
Pesan suara terpanjang di grup keluarga isinya: ___
Kalau kamu jadi presiden sehari, aturan pertamamu: ___
Hal yang paling susah dijelaskan ke nenek: ___
Isi tas orang yang terlalu siap untuk segala hal: ___
Cara paling ampuh mengusir nyamuk: ___
Hal yang dikatakan kucing oren sebelum kabur: ___
Tagline untuk warung kopi dekat kampus: ___
Kebiasaan aneh yang tidak mau kamu akui: ___
Nama acara TV yang pasti ditonton bapak-bapak: ___
Hal yang terjadi kalau Wi-Fi mati seharian: ___
Kalimat pembuka yang salah untuk pidato pernikahan: ___
Hadiah dari tetangga yang bikin bingung: ___
Hal yang kamu lakukan kalau jadi tidak terlihat sehari: ___
Isi ramalan di dalam kue keberuntungan versi Indonesia: ___
Nama tempat les untuk orang dewasa yang malas: ___
Kenapa dinosaurus punah, menurut anak SD: ___
Hal yang tidak boleh ditulis di CV: ___
Suara yang paling menakutkan di tengah malam: ___
Pertanyaan yang paling ditakuti saat lebaran: ___
Lagu wajib saat macet di jalan tol: ___
Pengalaman paling aneh di angkot: ___
Hal yang dibicarakan ikan di akuarium: ___
Merek kosmetik untuk kucing: ___
Kalimat yang bikin semua orang langsung diam: ___
Isi dompet orang di tanggal tua: ___
Nama zodiak baru yang belum diakui: ___
Hal yang dibawa pulang dari kondangan selain berkat: ___
Larangan baru di kos-kosan: ___
Hal yang ada di pikiran pas lagi upacara: ___
Kalau gorengan punya perasaan, yang paling sedih adalah: ___
Hal yang tidak boleh kamu tanyakan ke tukang parkir: ___
Nama toko yang jual barang yang sudah hilang: ___
Sinopsis sinetron tentang tukang sayur: ___
Pesan yang tertulis di kertas contekan zaman sekolah: ___
Hal pertama yang dilakukan saat menang lotre: ___
Kenapa tetangga selalu memutar musik keras: ___
Nama paket wisata untuk orang yang malas jalan: ___
Hal yang dipikirkan bapak-bapak saat memancing: ___
`);

// ── Cerita Sambung ─────────────────────────────────────────────────────
export const CERITA_AWAL = lines(`
Pada suatu pagi yang aneh, seekor kucing
Di ujung gang dekat rumah, ada warung yang
Tiba-tiba listrik padam dan semua orang
Pak RT berdiri di depan kami lalu
Saat membuka kulkas, aku menemukan
Di kelas yang sepi itu, papan tulis
Kemarin sore, tukang bakso yang biasa lewat
Di grup WhatsApp keluarga, Om Budi mengirim
Ketika kereta berhenti di tengah sawah, masinis
Seorang astronot mendarat di lapangan desa dan
Di dalam tas yang tertinggal di angkot, ada
Ibu kos memanggil semua penghuni karena
Pada malam tujuh belasan, panitia lomba
Di pasar pagi, seorang pedagang ayam
Robot pembersih di kantor mulai
Kakek bercerita bahwa dulu di desa ini
Ketika semua orang tertidur, boneka di lemari
Di kantin sekolah, ibu penjual gorengan
Hujan deras turun dan dari langit jatuh
Aku bangun tidur dan sadar bahwa hari ini
Seekor ayam jago masuk ke kantor kelurahan lalu
Di bandara, petugas menemukan koper yang
Tetangga sebelah tiba-tiba membangun
Saat sedang karaoke, mikrofon mulai
Di dasar laut, seekor ikan teri bermimpi
Pada hari pertama kerja, bos baru kami
Dompet yang hilang minggu lalu kembali dengan
Di tengah konser, gitaris tiba-tiba
Ojek online yang kupesan datang naik
Semua jam di kota berhenti tepat ketika
`);

// ── Adu Debat ──────────────────────────────────────────────────────────
/** Pernyataan. Sisi Pro membela, Kontra menolak. */
export const DEBAT = lines(`
Bubur ayam lebih enak diaduk.
Sarapan lebih penting daripada makan malam.
Kucing lebih baik daripada anjing.
Mandi pagi lebih penting daripada mandi sore.
Pantai lebih seru daripada gunung.
Mi instan pakai nasi itu wajar.
Membalas chat cepat adalah tanda sopan.
Musim hujan lebih enak daripada musim kemarau.
Tidur siang harus diwajibkan untuk orang dewasa.
Nasi padang lebih enak dibungkus daripada makan di tempat.
Telur ceplok lebih baik daripada telur dadar.
Nonton film di rumah lebih enak daripada di bioskop.
Kerja dari rumah lebih produktif daripada di kantor.
Gorengan adalah makanan pokok.
Es teh manis lebih segar daripada es jeruk.
Belanja di pasar lebih seru daripada di supermarket.
Jalan kaki lebih menyenangkan daripada naik motor.
Pakai sandal ke mal itu sah.
Durian adalah raja buah.
Hidup di desa lebih enak daripada di kota.
Kerupuk wajib ada di setiap makanan.
Bangun pagi membuat hidup lebih baik.
Kopi lebih baik daripada teh.
Main game adalah olahraga.
Cokelat lebih enak daripada keju.
Menonton ulang film favorit lebih seru daripada film baru.
Liburan sendiri lebih enak daripada rame-rame.
Martabak manis lebih enak daripada martabak telur.
Pesan suara lebih baik daripada mengetik.
Lagu lama lebih bagus daripada lagu sekarang.
Sambal harus pedas sekali.
Anak muda harus bisa memasak.
Hujan-hujanan itu menyenangkan.
Puasa media sosial seminggu itu perlu.
Ojek online lebih baik daripada angkot.
Makan pakai tangan lebih nikmat.
Sepak bola adalah olahraga terbaik.
Rumah harus selalu rapi.
Bakso lebih enak daripada mi ayam.
Dinosaurus lebih keren daripada naga.
Lebih baik terlambat daripada tidak datang sama sekali.
Superhero lebih keren daripada penyihir.
Hewan peliharaan wajib punya akun media sosial sendiri.
Semua orang harus bisa berenang.
AC lebih baik daripada kipas angin.
Sekolah sebaiknya masuk jam 9 pagi.
Malam minggu lebih seru daripada Jumat malam.
Mengantre adalah keterampilan hidup paling penting.
Teh tawar lebih enak daripada teh manis.
Kerja kelompok lebih baik daripada kerja sendiri.
Tukang parkir minimarket itu perlu.
Kaus kaki harus selalu sepasang.
Ulang tahun harus dirayakan besar-besaran.
Mending punya sedikit teman dekat daripada banyak kenalan.
Lebih baik jadi kaya daripada terkenal.
Hari Senin tidak seburuk itu.
Sinetron mengajarkan banyak hal.
Semua makanan lebih enak kalau digoreng.
Nasi harus dimakan dalam keadaan hangat.
Lebih baik naik kereta daripada pesawat.
Menulis tangan lebih baik daripada mengetik.
Tidur dengan lampu menyala itu lebih nyaman.
Lebih baik bisa terbang daripada bisa menghilang.
Belajar malam lebih efektif daripada belajar pagi.
Kue lebaran terbaik adalah nastar.
Gajian sebaiknya dibayar tiap minggu.
Membaca buku lebih seru daripada menonton film.
Kucing oren adalah kucing paling nakal.
Lebih baik datang terlalu awal daripada mepet.
Rebahan adalah hobi.
`);

// ── Dua Jujur Satu Bohong ──────────────────────────────────────────────
/** Ide topik untuk membantu yang bingung mau cerita apa. */
export const DUA_JUJUR_TOPIK = lines(`
Masa kecil
Makanan
Liburan
Sekolah atau kampus
Pekerjaan
Keluarga
Hal memalukan
Bakat tersembunyi
Hewan
Pengalaman pertama
Barang yang dimiliki
Orang terkenal yang pernah ditemui
Ketakutan
Kebiasaan aneh
Kecelakaan kecil
`);
