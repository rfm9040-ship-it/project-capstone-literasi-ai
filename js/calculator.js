// Logika perhitungan murni (tanpa DOM) agar mudah diuji.
const Calc = (() => {
  const ok = n => typeof n === 'number' && isFinite(n);
  const rp = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(ok(n) ? n : 0);
  const fmt = (n, d = 2) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }).format(ok(n) ? n : 0);

  // Validasi input baterai yang dipakai kalkulator biaya dan waktu
  function cekBaterai(v) {
    if (!ok(v.kapasitas) || v.kapasitas <= 0) return 'Kapasitas baterai harus lebih dari 0 kWh.';
    if (!ok(v.soc0) || v.soc0 < 0 || v.soc0 > 100) return 'Baterai saat ini harus antara 0 dan 100%.';
    if (!ok(v.soc1) || v.soc1 < 0 || v.soc1 > 100) return 'Target pengisian harus antara 0 dan 100%.';
    if (v.soc1 <= v.soc0) return 'Target pengisian harus lebih besar dari baterai saat ini.';
    if (!ok(v.efisiensi) || v.efisiensi <= 0 || v.efisiensi > 100) return 'Efisiensi harus antara 1 dan 100%.';
    return null;
  }

  function biaya(v) {
    const e = cekBaterai(v);
    if (e) return { error: e };
    if (!ok(v.tarif) || v.tarif <= 0) return { error: 'Tarif listrik harus lebih dari 0 Rp/kWh.' };
    if (!ok(v.kali) || v.kali < 0) return { error: 'Jumlah pengisian per bulan tidak boleh negatif.' };
    const energiBaterai = v.kapasitas * (v.soc1 - v.soc0) / 100;      // kWh masuk baterai
    const energiJaringan = energiBaterai / (v.efisiensi / 100);        // kWh diambil dari listrik rumah
    return { energiBaterai, energiJaringan, biaya: energiJaringan * v.tarif, tambah: v.soc1 - v.soc0,
             kali: v.kali, kwhBulan: energiJaringan * v.kali, biayaBulan: energiJaringan * v.tarif * v.kali };
  }

  function waktu(v) {
    const e = cekBaterai(v);
    if (e) return { error: e };
    if (!ok(v.kw) || v.kw <= 0) return { error: 'Daya charger harus lebih dari 0 kW.' };
    const energiBaterai = v.kapasitas * (v.soc1 - v.soc0) / 100;
    const energiJaringan = energiBaterai / (v.efisiensi / 100);
    const menitTotal = Math.round(energiJaringan / v.kw * 60);
    return { energiBaterai, energiJaringan, jam: Math.floor(menitTotal / 60), menit: menitTotal % 60 };
  }

  const VA_STANDAR = [900, 1300, 2200, 3500, 4400, 5500, 6600, 7700, 10600, 11000, 13200, 16500];

  function daya(v) {
    if (!ok(v.va) || v.va <= 0) return { error: 'Daya rumah (VA) harus lebih dari 0.' };
    if (!ok(v.pf) || v.pf < 0.1 || v.pf > 1) return { error: 'Faktor daya harus antara 0,1 dan 1.' };
    if (!ok(v.beban) || v.beban < 0) return { error: 'Beban rumah tidak boleh negatif.' };
    if (!ok(v.charger) || v.charger < 0) return { error: 'Daya charger tidak boleh negatif.' };
    if (!ok(v.jam) || v.jam < 0 || v.jam > 24) return { error: 'Jam pemakaian harus antara 0 dan 24.' };
    const aktif = v.va * v.pf;                 // Watt yang benar-benar tersedia
    const totalCharge = v.beban + v.charger;   // beban rumah + mobil
    const pakai = totalCharge / aktif * 100;
    const sisa = aktif - v.beban;              // ruang untuk charger
    let status = 'Aman', kelas = 'ok';
    if (pakai > 100) { status = 'Berpotensi kelebihan beban'; kelas = 'bad'; }
    else if (pakai > 80) { status = 'Mepet, hati-hati'; kelas = 'warn'; }
    const rekom = [];
    if (pakai > 80) {
      if (sisa > 0) rekom.push(`Turunkan daya charger maksimal sekitar ${fmt(Math.floor(sisa * 0.8), 0)} W (batas aman 80%).`);
      rekom.push('Isi daya saat peralatan besar (AC, pompa, setrika) dimatikan, misalnya malam hari.');
      const perlu = totalCharge / v.pf / 0.8;
      const naik = VA_STANDAR.find(x => x >= perlu);
      rekom.push(naik ? `Pertimbangkan menaikkan daya ke ${fmt(naik, 0)} VA (konsultasikan dengan PLN dan teknisi listrik).` : 'Kebutuhan melebihi golongan umum rumah tangga, konsultasikan dengan teknisi listrik.');
    }
    return { aktif, totalRumah: v.beban, totalCharge, pakai, sisa, status, kelas, rekom, kwhRumahBulan: v.beban * v.jam * 30 / 1000 };
  }

  return { rp, fmt, biaya, waktu, daya };
})();
