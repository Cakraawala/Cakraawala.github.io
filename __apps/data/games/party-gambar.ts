// Konten game gambar Batch 4 chunk B. Kata untuk Tebak Gambar dan Pelukis Gadungan memakai CHARADE_WORDS (Tebak Gaya).

/** Kategori Tebak Gaya yang enak digambar. */
export const DRAW_CATEGORIES = ["Hewan", "Benda", "Makanan", "Profesi", "Olahraga", "Kegiatan"];

/** Kalimat pembuka Gambar Berantai: pendek, bisa digambar, sedikit absurd. */
export const GAMBAR_AWAL = `
Kucing naik motor sambil makan bakso
Gajah main ayunan di taman
Ikan memancing manusia
Nenek main skateboard
Astronot jualan gorengan di bulan
Sapi pakai kacamata hitam di pantai
Robot menyapu halaman rumah
Dinosaurus antre beli es krim
Bebek jadi polisi lalu lintas
Pohon kelapa tumbuh di atas mobil
Hujan turun berbentuk permen
Monyet main gitar di atas genteng
Tukang bakso dikejar angsa
Ayam jago bangun kesiangan
Rumah terbang dibawa balon
Kura-kura balapan dengan siput
Bapak-bapak tidur di hammock antara dua pohon
Kepiting potong rambut di salon
Pinguin kepanasan di gurun
Anak kecil menunggang naga
Kulkas jalan-jalan ke pasar
Singa takut tikus
Pesawat kertas mendarat di kepala guru
Ular pakai dasi kupu-kupu
Matahari pakai topi
Kereta api lewat di atas pelangi
Burung hantu membaca buku pakai senter
Kambing main sepak bola
Siput kecil makan semangka
Payung terbang ditiup angin
Badut naik unta
Koki memasak di atas perahu
Gurita main drum
Sepeda punya sayap
Kucing tidur di dalam kardus
Bulan makan donat
Bapak memotong rumput dengan gunting kuku
Kelinci melompat ke dalam topi
Jerapah pakai syal panjang
Mobil mogok di tengah sungai
`
  .trim()
  .split("\n")
  .map((s) => s.trim())
  .filter(Boolean);
