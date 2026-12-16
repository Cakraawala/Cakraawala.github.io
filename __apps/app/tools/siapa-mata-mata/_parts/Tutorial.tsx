import type { ReactNode } from "react";

function H({ children }: { children: ReactNode }) {
  return <p className="mt-5 font-semibold first:mt-0">{children}</p>;
}

function Line({ who, children }: { who: string; children: ReactNode }) {
  return (
    <p>
      <b className="text-ink">{who}:</b> {children}
    </p>
  );
}

/** Long how-to for Siapa Mata-mata, shown in an InfoModal. */
export default function Tutorial({ rounds }: { rounds: number }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-muted">
      <H>Intinya</H>
      <p>
        Semua pemain dapat <b className="text-ink">lokasi yang sama</b> dan peran masing-masing. Satu orang (atau dua) jadi <b className="text-ink">mata-mata</b> dan
        tidak tahu lokasinya. Kalian gantian saling tanya. Warga berusaha menemukan mata-mata, mata-mata berusaha menebak lokasi tanpa ketahuan.
      </p>

      <H>Yang perlu disiapkan</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Satu HP untuk dioper, 3 sampai 12 pemain. Paling seru 5 sampai 8 orang.</li>
        <li>Duduk melingkar supaya gampang gantian bertanya.</li>
        <li>Pilih 1 mata-mata untuk pemula. 2 mata-mata cocok kalau pemainnya 7 orang ke atas.</li>
      </ul>

      <H>Langkah main</H>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Isi nama semua pemain, pilih jumlah mata-mata dan waktu, lalu tekan Bagikan peran.</li>
        <li>
          HP dioper satu per satu. Tiap orang tekan Lihat peranku, ingat lokasi dan perannya, lalu tutup dan oper ke nama berikutnya. Jangan sampai orang lain ikut
          lihat.
        </li>
        <li>Setelah semua lihat, timer jalan dan aplikasi menunjuk siapa yang bertanya pertama.</li>
        <li>Penanya memilih satu orang dan bertanya apa saja soal lokasi. Yang ditanya menjawab, lalu dia yang bertanya berikutnya ke orang lain.</li>
        <li>Lanjut terus sampai ada yang mau menuduh, mata-mata mau menebak lokasi, atau waktu habis.</li>
      </ol>

      <H>Aturan bertanya</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Jangan pernah menyebut nama lokasinya.</li>
        <li>Tidak boleh langsung balik bertanya ke orang yang barusan menanyaimu.</li>
        <li>Satu giliran satu pertanyaan, satu jawaban. Tidak perlu panjang.</li>
        <li>Jawaban boleh dikarang sesuai peranmu, asal masih masuk akal untuk lokasi itu.</li>
      </ul>

      <H>Contoh satu ronde</H>
      <p>
        Pemainnya Andi, Budi, Citra, Dewi, dan Eko. Lokasinya <b className="text-ink">Bandara</b>. Andi jadi pilot, Budi petugas check-in, Citra turis asing, Dewi
        porter. <b className="text-ink">Eko mata-mata</b>, layarnya cuma bilang &quot;Kamu mata-mata&quot;.
      </p>
      <div className="space-y-1.5 rounded-lg border border-line bg-surface p-3">
        <p className="text-xs">Aplikasi menunjuk Citra sebagai penanya pertama.</p>
        <Line who="Citra ke Eko">Biasanya kamu ke sini pakai baju apa?</Line>
        <Line who="Eko">Yang nyaman aja, soalnya bisa lama di sini.</Line>
        <p className="text-xs">
          Eko belum tahu lokasinya, jadi dia jawab umum. Jawaban seperti ini aman, tapi kalau terlalu sering bisa bikin curiga.
        </p>
        <Line who="Eko ke Andi">Kamu sering ke sini?</Line>
        <Line who="Andi">Hampir tiap hari, malah kadang nginep di kota lain gara-gara tempat ini.</Line>
        <p className="text-xs">
          Eko tidak boleh balik bertanya ke Citra, jadi dia pilih Andi. Jawaban Andi cukup jelas buat warga, tapi untuk mata-mata masih bisa Bandara, Stasiun, atau
          Terminal bus.
        </p>
        <Line who="Andi ke Dewi">Barang apa yang paling sering kamu pegang di sini?</Line>
        <Line who="Dewi">Koper orang. Berat-berat semua.</Line>
        <p className="text-xs">
          Ini petunjuk besar buat Eko. Dia diam-diam mencoret lokasi yang tidak ada kopernya di daftar lokasi.
        </p>
        <Line who="Dewi ke Budi">Kamu pernah marah sama orang di sini?</Line>
        <Line who="Budi">Sering, apalagi kalau bagasinya kelebihan tapi tidak mau bayar.</Line>
      </div>
      <p>Dari sini ada dua kemungkinan akhir:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <b className="text-ink">Eko menebak duluan.</b> Dia bilang mau menebak, tekan Mata-mata menebak lokasi, lalu pilih Bandara. Tebakannya benar, mata-mata
          menang. Kalau salah pilih, warga yang menang.
        </li>
        <li>
          <b className="text-ink">Warga menuduh duluan.</b> Dewi curiga karena jawaban Eko selalu umum. Semua diskusi sebentar, lalu voting angkat tangan. Kalau
          mayoritas setuju, tekan Tuduh seseorang dan pilih Eko. Eko memang mata-mata, warga menang. Kalau yang dituduh ternyata warga biasa, mata-mata menang.
        </li>
      </ul>

      <H>Cara menang</H>
      <div className="overflow-hidden rounded-lg border border-line">
        {[
          ["Warga menuduh orang yang benar", "Warga menang"],
          ["Warga menuduh orang yang salah", "Mata-mata menang"],
          ["Mata-mata menebak lokasi dengan benar", "Mata-mata menang"],
          ["Mata-mata menebak lokasi yang salah", "Warga menang"],
        ].map(([a, b]) => (
          <div key={a} className="flex justify-between gap-3 border-b border-line px-3 py-2 last:border-b-0">
            <span>{a}</span>
            <b className="shrink-0 text-ink">{b}</b>
          </div>
        ))}
      </div>
      <ul className="list-disc space-y-1 pl-5">
        <li>Menuduh dan menebak cuma sekali. Begitu ditekan, ronde langsung selesai.</li>
        <li>Kalau waktu habis, diskusi sebentar lalu wajib menuduh satu orang.</li>
        <li>Mata-mata boleh menebak kapan saja, bahkan saat bukan gilirannya.</li>
      </ul>

      <H>Kalau pakai 2 mata-mata</H>
      <p>
        Dua mata-mata tidak tahu siapa rekannya. Menuduh salah satu dari mereka sudah cukup untuk warga menang. Salah satu mata-mata menebak lokasi dengan benar sudah
        cukup untuk mata-mata menang.
      </p>

      <H>Daftar lokasi</H>
      <p>
        Tiap ronde aplikasi menampilkan {rounds} lokasi acak, dan lokasi yang sedang dimainkan pasti ada di daftar itu. Daftar ini kelihatan oleh semua pemain. Tap
        nama lokasi untuk mencoret, cuma jadi catatan di layar dan tidak memengaruhi permainan.
      </p>

      <H>Tips untuk warga</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Tanya hal yang cuma bisa dijawab orang yang tahu lokasinya, tapi jangan terlalu jelas. &quot;Di sini bau apa?&quot; lebih bagus dari &quot;Kamu naik pesawat apa?&quot;</li>
        <li>Perhatikan siapa yang jawabannya selalu umum, ragu-ragu, atau cuma mengulang jawaban orang lain.</li>
        <li>Jawab sesuai peranmu. Pilot dan porter melihat bandara dari sisi yang beda, dan itu bikin jawabanmu terdengar meyakinkan.</li>
      </ul>

      <H>Tips untuk mata-mata</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Dengarkan dulu. Pertanyaan dan jawaban beberapa putaran pertama biasanya sudah cukup mempersempit pilihan.</li>
        <li>Jawab dengan kalimat yang cocok di banyak tempat, misalnya &quot;Tergantung jamnya, kadang ramai kadang sepi.&quot;</li>
        <li>Saat bertanya, pilih pertanyaan yang jawabannya bisa membedakan dua lokasi yang kamu curigai.</li>
        <li>Kalau mulai dituduh, lebih baik langsung menebak daripada menunggu kalah voting.</li>
      </ul>

      <H>Contoh pertanyaan</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Jam berapa biasanya kamu di sini?</li>
        <li>Kamu ke sini sendiri atau bareng orang lain?</li>
        <li>Apa yang bikin kamu kesal di tempat ini?</li>
        <li>Kalau bawa anak kecil ke sini, aman tidak?</li>
        <li>Berapa lama biasanya kamu di sini?</li>
      </ul>
    </div>
  );
}
