// Penyimpanan LocalStorage: data terakhir dan riwayat perhitungan.
const Store = {
  get(key, def) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* penyimpanan penuh/diblokir */ } }
};
const History = {
  all() { return Store.get('ev_history', []); },
  add(jenis, ringkasan) {
    const list = this.all();
    list.unshift({ id: Date.now(), jenis, ringkasan, tanggal: new Date().toLocaleString('id-ID') });
    Store.set('ev_history', list.slice(0, 100));
  },
  clear() { Store.set('ev_history', []); }
};
