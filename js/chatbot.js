// Logika chatbot dipisah dari tampilan.
// Saat ini: berbasis aturan + knowledge base (BUKAN model AI).
// Untuk integrasi Claude/OpenAI API, ganti isi ChatBot.reply() dengan fetch ke backend Anda
// (jangan menaruh API key di JavaScript browser).
const ChatBot = (() => {
  const KB = [
    { id: 'beda', keys: ['perbedaan', 'beda', 'kwh', 'kw', 'va', 'watt', 'apa itu'], answer: () =>
      'Watt (W): daya yang dipakai sesaat. kW = 1.000 W.\nkWh: energi (daya × waktu). Inilah yang ditagihkan PLN. Charger 7 kW selama 1 jam memakai 7 kWh.\nVA: daya semu, batas daya langganan rumah. Daya aktif (W) = VA × faktor daya, jadi 2.200 VA sekitar 1.760 W jika faktor daya 0,8.' },
    { id: 'cukup', keys: ['cukup', 'va', 'listrik rumah', 'daya rumah', 'kuat', 'jeglek', 'mcb'], answer: t => {
      const m = t.match(/(\d[\d.]*)\s*va/); const va = m ? Number(m[1].replace(/\./g, '')) : 2200;
      const aktif = va * 0.8;
      return `Dengan ${Calc.fmt(va, 0)} VA dan faktor daya 0,8, daya aktif tersedia sekitar ${Calc.fmt(aktif, 0)} W.\nJika peralatan rumah memakai 800 W, sisa ruang untuk charger sekitar ${Calc.fmt(Math.max(0, aktif - 800), 0)} W. Charger portabel 1.300 W (6 A) biasanya masih muat, charger 2.300 W atau lebih tidak aman bersama beban lain.\nGunakan menu Kebutuhan Daya Rumah dengan data beban Anda untuk hasil yang lebih akurat.`; } },
    { id: 'waktu', keys: ['lama', 'waktu', 'berapa jam', 'durasi'], answer: (t, c) => c.waktu
      ? `Dengan data terakhir Anda, pengisian membutuhkan sekitar ${c.waktu.jam} jam ${c.waktu.menit} menit.`
      : 'Waktu = energi dari jaringan (kWh) / daya charger (kW). Contoh: 26,7 kWh dengan charger 7,4 kW sekitar 3 jam 36 menit. Isi menu Waktu Pengisian untuk data Anda.' },
    { id: 'biaya', keys: ['biaya', 'bayar', 'harga', 'berapa rupiah', 'rp', 'mengisi'], answer: (t, c) => c.biaya
      ? `Dengan data terakhir Anda, satu kali pengisian memakai ${Calc.fmt(c.biaya.energiJaringan)} kWh dari jaringan dengan biaya sekitar ${Calc.rp(c.biaya.biaya)}.`
      : 'Biaya = energi dari jaringan (kWh) × tarif (Rp/kWh). Isi menu Biaya Pengisian dengan kapasitas baterai dan tarif Anda untuk hasil yang tepat.' },
    { id: 'bulanan', keys: ['bulanan', 'per bulan', 'sebulan', 'bulan'], answer: (t, c) => c.biaya
      ? `Dengan ${c.biaya.kali} kali pengisian per bulan, estimasi konsumsi mobil ${Calc.fmt(c.biaya.kwhBulan)} kWh dan biaya sekitar ${Calc.rp(c.biaya.biayaBulan)}.`
      : 'Konsumsi bulanan = energi per pengisian × jumlah pengisian per bulan. Isi menu Biaya Pengisian untuk menghitungnya.' },
    { id: 'hemat', keys: ['hemat', 'murah', 'menghemat', 'irit', 'tips'], answer: () =>
      'Tips menghemat:\n1. Isi daya di rumah, biasanya lebih murah daripada charger umum.\n2. Cek apakah PLN di wilayah Anda punya program tarif khusus pengisian kendaraan listrik.\n3. Hindari mengisi sampai 100% jika tidak perlu, pakai 20–80% untuk harian.\n4. Pakai charger berefisiensi tinggi dan hindari mengisi bersamaan dengan beban besar.' }
  ];

  // Memilih topik dengan jumlah kata kunci cocok terbanyak
  function pilih(text) {
    let best = null, skor = 0;
    for (const k of KB) { const s = k.keys.filter(w => new RegExp('\\b' + w + '\\b').test(text)).length; if (s > skor) { skor = s; best = k; } }
    return best;
  }

  // Dibuat async supaya mudah diganti dengan pemanggilan API AI nantinya.
  async function reply(text, ctx = {}) {
    const t = text.toLowerCase();
    const topik = pilih(t);
    if (!topik) return 'Maaf, saya belum paham pertanyaan itu. Coba tanyakan tentang biaya pengisian, kecukupan daya rumah, waktu pengisian, tips hemat, konsumsi bulanan, atau perbedaan kWh, kW, VA, dan Watt.';
    return topik.answer(t, ctx);
  }

  const contoh = ['Berapa biaya mengisi baterai mobil listrik saya?', 'Apakah listrik rumah 2.200 VA cukup untuk mengisi mobil listrik?', 'Berapa lama waktu yang dibutuhkan untuk mengisi baterai?', 'Bagaimana cara menghemat biaya pengisian daya?', 'Berapa estimasi konsumsi listrik bulanan mobil listrik?', 'Apa perbedaan kWh, kW, VA, dan Watt?'];
  return { reply, contoh, mode: 'rule-based' };
})();
