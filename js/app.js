// Navigasi, formulir, dashboard, dan chatbot UI.
const $ = id => document.getElementById(id);
const num = id => { const v = $(id).value.trim(); return v === '' ? NaN : Number(v); };
const last = Store.get('ev_last', {});   // hasil perhitungan terakhir
const ringkas = {};                      // ringkasan teks untuk riwayat
let chart = null;

const stats = rows => '<div class="stats">' + rows.map(([l, v]) => `<div class="stat"><span>${l}</span><b>${v}</b></div>`).join('') + '</div>';

// ---------- Navigasi ----------
function go() {
  const page = location.hash.slice(1) || 'dashboard';
  const target = $(page) ? page : 'dashboard';
  document.querySelectorAll('.page').forEach(p => p.hidden = p.id !== target);
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + target));
  $('sidebar').classList.remove('open');
  if (target === 'dashboard') renderDash();
  if (target === 'riwayat') renderHist();
  window.scrollTo(0, 0);
}

// ---------- Kalkulator ----------
function hitungBiaya(silent) {
  const r = Calc.biaya({ kapasitas: num('b_kap'), soc0: num('b_soc0'), soc1: num('b_soc1'), efisiensi: num('b_ef'), tarif: num('b_tarif'), kali: num('b_kali') });
  $('b_err').textContent = r.error || '';
  if (r.error) { if (!silent) $('b_out').hidden = true; return; }
  last.biaya = r; Store.set('ev_last', last);
  ringkas.biaya = `Biaya pengisian ${num('b_soc0')}→${num('b_soc1')}%: ${Calc.fmt(r.energiJaringan)} kWh, ${Calc.rp(r.biaya)}`;
  $('b_out').hidden = false;
  $('b_out').innerHTML = stats([['Energi masuk baterai', Calc.fmt(r.energiBaterai) + ' kWh'], ['Energi dari jaringan', Calc.fmt(r.energiJaringan) + ' kWh'],
    ['Baterai bertambah', Calc.fmt(r.tambah, 0) + '%'], ['Biaya sekali pengisian', Calc.rp(r.biaya)], ['Konsumsi mobil / bulan', Calc.fmt(r.kwhBulan) + ' kWh'], ['Biaya / bulan', Calc.rp(r.biayaBulan)]])
    + '<p class="hint">Estimasi, bukan tagihan resmi PLN.</p>';
}

function hitungWaktu(silent) {
  const r = Calc.waktu({ kapasitas: num('w_kap'), soc0: num('w_soc0'), soc1: num('w_soc1'), efisiensi: num('w_ef'), kw: num('w_kw') });
  $('w_err').textContent = r.error || '';
  if (r.error) { if (!silent) $('w_out').hidden = true; return; }
  last.waktu = r; Store.set('ev_last', last);
  ringkas.waktu = `Waktu pengisian ${num('w_soc0')}→${num('w_soc1')}% dengan ${num('w_kw')} kW: ${r.jam} jam ${r.menit} menit`;
  $('w_out').hidden = false;
  $('w_out').innerHTML = stats([['Energi masuk baterai', Calc.fmt(r.energiBaterai) + ' kWh'], ['Energi dari jaringan', Calc.fmt(r.energiJaringan) + ' kWh'], ['Estimasi waktu', `${r.jam} jam ${r.menit} menit`]]);
}

function hitungDaya(silent) {
  const r = Calc.daya({ va: num('r_va'), pf: num('r_pf'), beban: num('r_beban'), charger: num('r_charger'), jam: num('r_jam') });
  $('r_err').textContent = r.error || '';
  if (r.error) { if (!silent) $('r_out').hidden = true; return; }
  last.daya = r; Store.set('ev_last', last);
  ringkas.daya = `Daya rumah ${num('r_va')} VA: pemakaian ${Calc.fmt(r.pakai, 0)}% saat mengisi (${r.status})`;
  $('r_out').hidden = false;
  $('r_out').innerHTML = stats([['Daya aktif tersedia', Calc.fmt(r.aktif, 0) + ' W'], ['Kebutuhan rumah', Calc.fmt(r.totalRumah, 0) + ' W'], ['Kebutuhan saat mengisi', Calc.fmt(r.totalCharge, 0) + ' W'], ['Pemakaian dari daya aktif', Calc.fmt(r.pakai, 0) + '%']])
    + `<p><span class="badge ${r.kelas}">${r.status}</span></p>`
    + (r.rekom.length ? '<h2>Rekomendasi</h2><ul>' + r.rekom.map(x => `<li>${x}</li>`).join('') + '</ul>' : '<p class="hint">Daya rumah mencukupi dengan margin di bawah 80%.</p>');
}

function simpan(jenis, errId) {
  if (!ringkas[jenis]) { $(errId).textContent = 'Hitung dulu sebelum menyimpan.'; return; }
  History.add({ biaya: 'Biaya', daya: 'Daya rumah', waktu: 'Waktu' }[jenis], ringkas[jenis]);
  $(errId).textContent = ''; alert('Tersimpan ke riwayat.');
}

// ---------- Dashboard ----------
function renderDash() {
  const b = last.biaya, w = last.waktu, d = last.daya;
  $('d_biaya').textContent = b ? Calc.rp(b.biaya) : '–';
  $('d_biaya2').textContent = b ? Calc.rp(b.biayaBulan) + ' / bulan' : '';
  $('d_ev').textContent = b ? Calc.fmt(b.kwhBulan) + ' kWh' : '–';
  $('d_rumah').textContent = d ? Calc.fmt(d.kwhRumahBulan) + ' kWh' : '–';
  $('d_waktu').textContent = w ? `${w.jam} j ${w.menit} m` : '–';
  $('d_status').innerHTML = d ? `<span class="badge ${d.kelas}">${d.status}</span>` : '–';
  $('d_status2').textContent = d ? `${Calc.fmt(d.pakai, 0)}% dari ${Calc.fmt(d.aktif, 0)} W` : '';
  const rec = History.all().slice(0, 3);
  $('d_recent').innerHTML = rec.length ? rec.map(h => `<li>${h.ringkasan}<time>${h.tanggal}</time></li>`).join('') : '<li>Belum ada riwayat. Hitung lalu pilih “Simpan ke riwayat”.</li>';
  if (typeof Chart === 'undefined' || $('dashboard').hidden) return;
  const data = [d ? d.kwhRumahBulan : 0, b ? b.kwhBulan : 0];
  if (chart) { chart.data.datasets[0].data = data; chart.update(); return; }
  chart = new Chart($('chart'), { type: 'bar', data: { labels: ['Rumah tangga', 'Mobil listrik'], datasets: [{ data, backgroundColor: ['#13315c', '#1fbf75'], borderRadius: 8 }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, title: { display: true, text: 'kWh / bulan' } } } } });
}

// ---------- Riwayat ----------
function renderHist() {
  const l = History.all();
  $('h_list').innerHTML = l.length ? l.map(h => `<li><b>${h.jenis}</b>: ${h.ringkasan}<time>${h.tanggal}</time></li>`).join('') : '<li>Riwayat kosong.</li>';
}

// ---------- Chatbot UI ----------
function addMsg(text, who) { const m = document.createElement('div'); m.className = 'msg ' + who; m.textContent = text; $('msgs').appendChild(m); $('msgs').scrollTop = 1e6; }
async function kirim(text) {
  text = text.trim(); if (!text) return;
  addMsg(text, 'user'); $('chatIn').value = '';
  addMsg(await ChatBot.reply(text, last), 'bot');
}

// ---------- Inisialisasi ----------
window.addEventListener('hashchange', go);
$('menuBtn').onclick = () => $('sidebar').classList.toggle('open');
$('b_hitung').onclick = () => hitungBiaya(false);
$('w_hitung').onclick = () => hitungWaktu(false);
$('r_hitung').onclick = () => hitungDaya(false);
$('b_simpan').onclick = () => simpan('biaya', 'b_err');
$('w_simpan').onclick = () => simpan('waktu', 'w_err');
$('r_simpan').onclick = () => simpan('daya', 'r_err');
$('h_clear').onclick = () => { if (confirm('Hapus semua riwayat?')) { History.clear(); renderHist(); } };
$('chatSend').onclick = () => kirim($('chatIn').value);
$('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter') kirim($('chatIn').value); });
$('chips').innerHTML = ChatBot.contoh.map(q => `<button type="button">${q}</button>`).join('');
$('chips').querySelectorAll('button').forEach(btn => btn.onclick = () => kirim(btn.textContent));
addMsg('Halo, saya EV Smart Assistant (berbasis aturan, belum memakai API AI). Pilih contoh pertanyaan di bawah atau tulis sendiri.', 'bot');

// Hitung senyap dengan data contoh agar dashboard langsung terisi
hitungBiaya(true); hitungWaktu(true); hitungDaya(true);
go();
