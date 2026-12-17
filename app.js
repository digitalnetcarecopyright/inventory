// DigitalNetCare@copyright
// ===== BLOK: DNC_CONFIG =====
const IS_PREVIEW = false; // Ubah menjadi false SAAT DEPLOY PRODUKSI agar terhubung murni ke Firebase tanpa data dummy

// PASTE FIREBASE CONFIG ANDA DI SINI
const firebaseConfig = {
  apiKey: "AIzaSyDw5-x6J6PLzdB9yCim00zPBzunrp4Yw9M",
  authDomain: "inventori-7508f.firebaseapp.com",
  projectId: "inventori-7508f",
  storageBucket: "inventori-7508f.firebasestorage.app",
  messagingSenderId: "754127711225",
  appId: "1:754127711225:web:f3aae9442d9bed83b1eb28"
};

const COLLECTIONS = {
  PENGGUNA: "pengguna",
  KATEGORI_BARANG: "kategori_barang",
  DATA_BARANG: "data_barang",
  TRANSAKSI_STOK: "transaksi_stok"
};

// ===== BLOK: DNC_PWA =====
(function pasangPwaRamahSubpath() {
  try {
    const manifest = {
      name: "Sistem Manajemen Inventaris Barang",
      short_name: "Inventaris DNC",
      start_url: location.href,
      scope: "./",
      display: "standalone",
      background_color: "#F0FDFA",
      theme_color: "#0D9488",
      icons: [
        {
          src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'%3E%3Crect width='192' height='192' rx='36' fill='%230D9488'/%3E%3Cpath d='M96 42L152 68L96 94L40 68L96 42Z' fill='%23FFFFFF'/%3E%3Cpath d='M40 104L96 130L152 104' stroke='%23CCFBF1' stroke-width='10' fill='none'/%3E%3Cpath d='M40 136L96 162L152 136' stroke='%23FFFFFF' stroke-width='10' fill='none'/%3E%3C/svg%3E",
          sizes: "192x192",
          type: "image/svg+xml"
        }
      ]
    };
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify(manifest));
    document.head.appendChild(link);

    if ("serviceWorker" in navigator) {
      const swCode = "self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));";
      const blob = new Blob([swCode], { type: "application/javascript" });
      const swUrl = URL.createObjectURL(blob);
      navigator.serviceWorker.register(swUrl, { scope: "./" }).catch(() => {});
    }
  } catch (_) {}
})();

// ===== BLOK: DNC_CORE =====
const esc = v => String(v === null || v === undefined ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const teks = v => String(v === null || v === undefined ? '' : v).toLowerCase();

function buatIdUnik() {
  return "dnc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}

function tanggalHariIniIso() {
  return new Date().toISOString().slice(0, 10);
}

function bulanTahunSekarang() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

function formatTanggal(nilai) {
  if (!nilai) return "-";
  const str = String(nilai);
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return str;
  return `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
}

function formatRupiah(angka) {
  const n = Number(angka || 0);
  return "Rp " + n.toLocaleString("id-ID");
}

function tampilkanToast(pesan, tipe = "sukses") {
  const wadah = document.getElementById("dnc-toast-container");
  if (!wadah) return;
  const el = document.createElement("div");
  el.className = "dnc-toast" + (tipe === "error" ? " error" : "");
  el.textContent = pesan;
  wadah.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

async function denganLoading(btn, teksProses, kerja) {
  if (!btn) return await kerja();
  const asli = btn.textContent;
  btn.disabled = true;
  btn.textContent = teksProses;
  try {
    return await kerja();
  } catch (e) {
    tampilkanToast(e && e.message ? e.message : "Terjadi kesalahan.", "error");
    return null;
  } finally {
    btn.disabled = false;
    btn.textContent = asli;
  }
}

function togglePassword(idInput, btn) {
  const inp = document.getElementById(idInput);
  if (!inp) return;
  const isPass = inp.type === "password";
  inp.type = isPass ? "text" : "password";
  const iconUse = btn ? btn.querySelector("use") : null;
  if (iconUse) iconUse.setAttribute("href", isPass ? "#icon-eye-off" : "#icon-eye");
}

function bukaKonfirmasi(pesan, onYa) {
  const modal = document.getElementById("dnc-modal-konfirmasi");
  const pesanEl = document.getElementById("dnc-konfirmasi-pesan");
  const btnYa = document.getElementById("dnc-konfirmasi-ya");
  const btnBatal = document.getElementById("dnc-konfirmasi-batal");
  if (!modal || !pesanEl || !btnYa || !btnBatal) return;

  pesanEl.textContent = pesan;
  modal.classList.remove("dnc-disembunyikan");

  const tutup = () => {
    modal.classList.add("dnc-disembunyikan");
    btnYa.onclick = null;
    btnBatal.onclick = null;
  };

  btnBatal.onclick = tutup;
  btnYa.onclick = async () => {
    await denganLoading(btnYa, "Menghapus...", async () => {
      await onYa();
      tutup();
    });
  };
}

let _chartJsPromise = null;
function muatChartJs() {
  if (window.Chart) return Promise.resolve(window.Chart);
  if (_chartJsPromise) return _chartJsPromise;
  _chartJsPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js";
    s.onload = () => resolve(window.Chart);
    s.onerror = () => reject(new Error("Gagal memuat pustaka grafik."));
    document.head.appendChild(s);
  });
  return _chartJsPromise;
}

const sudahDimuat = {
  "DNC-M1": false,
  "DNC-M2": false,
  "DNC-M3": false,
  "DNC-M4": false,
  "DNC-M5": false
};

// ===== BLOK: DNC_UI_HELPER =====
let _aksiSubmitModal = null;

function tutupModalFormDnc() {
  const modal = document.getElementById("dnc-modal-form");
  if (modal) modal.classList.add("dnc-disembunyikan");
  _aksiSubmitModal = null;
}

function bukaModalFormDnc(konfig) {
  const modal = document.getElementById("dnc-modal-form");
  const judulEl = document.getElementById("dnc-modal-judul");
  const wadahEl = document.getElementById("dnc-modal-fields");
  const btnSimpan = document.getElementById("dnc-modal-simpan");
  if (!modal || !judulEl || !wadahEl || !btnSimpan) return;

  judulEl.textContent = konfig.judul || "Form Data";
  btnSimpan.textContent = konfig.teksSimpan || "Simpan";
  wadahEl.innerHTML = "";

  (konfig.fields || []).forEach(f => {
    const grup = document.createElement("div");
    grup.className = "dnc-grup-field";

    const lbl = document.createElement("label");
    lbl.className = "dnc-label";
    lbl.setAttribute("for", "dnc-f-" + f.name);
    lbl.textContent = f.label;
    grup.appendChild(lbl);

    const nilaiAwal = f.value !== undefined && f.value !== null ? f.value : "";

    if (f.type === "select") {
      const sel = document.createElement("select");
      sel.className = "dnc-select";
      sel.id = "dnc-f-" + f.name;
      sel.name = f.name;
      (f.options || []).forEach(opt => {
        const o = document.createElement("option");
        o.value = opt.value;
        o.textContent = opt.label;
        if (String(opt.value) === String(nilaiAwal)) o.selected = true;
        sel.appendChild(o);
      });
      grup.appendChild(sel);
    } else if (f.type === "textarea") {
      const ta = document.createElement("textarea");
      ta.className = "dnc-textarea";
      ta.id = "dnc-f-" + f.name;
      ta.name = f.name;
      ta.value = nilaiAwal;
      if (f.placeholder) ta.placeholder = f.placeholder;
      grup.appendChild(ta);
    } else {
      const inp = document.createElement("input");
      inp.className = "dnc-input";
      inp.type = f.type || "text";
      inp.id = "dnc-f-" + f.name;
      inp.name = f.name;
      inp.value = nilaiAwal;
      if (f.placeholder) inp.placeholder = f.placeholder;
      if (f.min !== undefined) inp.min = String(f.min);
      if (f.step !== undefined) inp.step = String(f.step);
      grup.appendChild(inp);
    }

    wadahEl.appendChild(grup);
  });

  _aksiSubmitModal = async () => {
    const data = {};
    (konfig.fields || []).forEach(f => {
      const el = document.getElementById("dnc-f-" + f.name);
      if (!el) return;
      if (f.type === "number") {
        data[f.name] = el.value === "" ? 0 : Number(el.value);
      } else {
        data[f.name] = String(el.value || "").trim();
      }
    });
    await denganLoading(btnSimpan, "Menyimpan...", async () => {
      await konfig.onSubmit(data);
      tutupModalFormDnc();
    });
  };

  modal.classList.remove("dnc-disembunyikan");
}

function renderTabelDnc(tbodyId, kolomList, rowsHtml, pesanKosong = "Belum ada data") {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  if (!rowsHtml || rowsHtml.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${kolomList.length}" class="dnc-tabel-kosong">${esc(pesanKosong)}</td></tr>`;
    return;
  }
  tbody.innerHTML = rowsHtml.map(cells => {
    const tds = cells.map((cell, idx) => {
      const col = kolomList[idx];
      if (!col) return `<td>${cell}</td>`;
      if (col.isAction) {
        return `<td class="dnc-sel-aksi">${cell}</td>`;
      }
      return `<td data-label="${esc(col.label)}">${cell}</td>`;
    }).join("");
    return `<tr>${tds}</tr>`;
  }).join("");
}

// ===== BLOK: DNC_DATA_LAYER =====
const stateMemori = {
  pengguna: [],
  kategori_barang: [],
  data_barang: [],
  transaksi_stok: []
};

let _fbApp = null;
let _fbAuth = null;
let _fbDb = null;
let _fbSdk = null;

async function inisialisasiFirebaseJikaPerlu() {
  if (IS_PREVIEW) return null;
  if (_fbDb && _fbAuth && _fbSdk) return { app: _fbApp, auth: _fbAuth, db: _fbDb, sdk: _fbSdk };

  const [appMod, authMod, fsMod] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js")
  ]);

  _fbApp = appMod.initializeApp(firebaseConfig);
  _fbAuth = authMod.getAuth(_fbApp);
  _fbDb = fsMod.getFirestore(_fbApp);
  _fbSdk = { authMod, fsMod };
  return { app: _fbApp, auth: _fbAuth, db: _fbDb, sdk: _fbSdk };
}

function muatDataAwalPreview() {
  const hariIni = tanggalHariIniIso();
  stateMemori.pengguna = [
    {
      id: "usr_admin_01",
      dibuat: hariIni + "T08:00:00.000Z",
      email: "admin@inventaris.id",
      namaLengkap: "Raka Pratama",
      role: "Admin",
      statusAktif: true
    }
  ];
  stateMemori.kategori_barang = [
    {
      id: "kat_atk_01",
      dibuat: hariIni + "T08:05:00.000Z",
      kodeKategori: "KAT-ATK",
      namaKategori: "Alat Tulis Kantor",
      keterangan: "Kebutuhan kertas, tinta, dan perlengkapan administrasi"
    },
    {
      id: "kat_elk_02",
      dibuat: hariIni + "T08:10:00.000Z",
      kodeKategori: "KAT-ELK",
      namaKategori: "Elektronik & Kabel",
      keterangan: "Perangkat pendukung jaringan dan daya"
    }
  ];
  stateMemori.data_barang = [
    {
      id: "brg_001",
      dibuat: hariIni + "T08:15:00.000Z",
      kodeBarang: "BRG-001",
      namaBarang: "Kertas HVS A4 80gsm",
      kategoriId: "kat_atk_01",
      satuan: "rim",
      stokSaatIni: 45,
      stokMinimum: 15,
      hargaSatuan: 54000,
      lokasiSimpan: "Rak A-01"
    },
    {
      id: "brg_002",
      dibuat: hariIni + "T08:20:00.000Z",
      kodeBarang: "BRG-002",
      namaBarang: "Kabel LAN Cat6 10m",
      kategoriId: "kat_elk_02",
      satuan: "unit",
      stokSaatIni: 4,
      stokMinimum: 8,
      hargaSatuan: 85000,
      lokasiSimpan: "Rak B-03"
    }
  ];
  stateMemori.transaksi_stok = [
    {
      id: "trx_001",
      dibuat: hariIni + "T09:00:00.000Z",
      jenisTransaksi: "Masuk",
      tanggalTransaksi: hariIni,
      nomorReferensi: "PO-2026-011",
      barangId: "brg_001",
      jumlah: 50,
      stokSebelum: 0,
      stokSesudah: 50,
      pihakTerkait: "CV Sumber Makmur Jaya",
      catatan: "Stok awal pengadaan rutin",
      dicatatOlehId: "usr_admin_01"
    },
    {
      id: "trx_002",
      dibuat: hariIni + "T10:15:00.000Z",
      jenisTransaksi: "Keluar",
      tanggalTransaksi: hariIni,
      nomorReferensi: "OUT-2026-004",
      barangId: "brg_001",
      jumlah: 5,
      stokSebelum: 50,
      stokSesudah: 45,
      pihakTerkait: "Divisi Operasional",
      catatan: "Keperluan rapat koordinasi",
      dicatatOlehId: "usr_admin_01"
    }
  ];
}

async function dbList(namaKoleksi, opsi = {}) {
  if (IS_PREVIEW) {
    const arr = [...(stateMemori[namaKoleksi] || [])];
    arr.sort((a, b) => String(b.dibuat || "").localeCompare(String(a.dibuat || "")));
    return opsi.limit ? arr.slice(0, opsi.limit) : arr;
  }
  const { db, sdk } = await inisialisasiFirebaseJikaPerlu();
  const { collection, getDocs, query, orderBy, limit } = sdk.fsMod;
  const ref = collection(db, namaKoleksi);
  const constraints = [orderBy("dibuat", "desc")];
  if (opsi.limit) constraints.push(limit(opsi.limit));
  const q = query(ref, ...constraints);
  const snap = await getDocs(q);
  const hasil = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  stateMemori[namaKoleksi] = hasil;
  return hasil;
}

function cekDuplikatField(namaKoleksi, field, nilai, idPengecualian = "") {
  const target = teks(nilai).trim();
  if (!target) return false;
  const daftar = stateMemori[namaKoleksi] || [];
  return daftar.some(item => item.id !== idPengecualian && teks(item[field]).trim() === target);
}

function cekRelasiDipakai(namaKoleksiTarget, fieldRelasi, idReferensi) {
  const daftar = stateMemori[namaKoleksiTarget] || [];
  return daftar.some(item => String(item[fieldRelasi] || "") === String(idReferensi || ""));
}

async function dbCreate(namaKoleksi, payload) {
  const id = payload.id || buatIdUnik();
  const dibuat = payload.dibuat || new Date().toISOString();
  const dokumen = { ...payload, id, dibuat };

  if (IS_PREVIEW) {
    stateMemori[namaKoleksi] = [dokumen, ...(stateMemori[namaKoleksi] || [])];
    return dokumen;
  }
  const { db, sdk } = await inisialisasiFirebaseJikaPerlu();
  const { doc, setDoc } = sdk.fsMod;
  await setDoc(doc(db, namaKoleksi, id), dokumen);
  stateMemori[namaKoleksi] = [dokumen, ...(stateMemori[namaKoleksi] || [])];
  return dokumen;
}

async function dbUpdate(namaKoleksi, id, patch) {
  if (IS_PREVIEW) {
    stateMemori[namaKoleksi] = (stateMemori[namaKoleksi] || []).map(item =>
      item.id === id ? { ...item, ...patch } : item
    );
    return (stateMemori[namaKoleksi] || []).find(item => item.id === id) || null;
  }
  const { db, sdk } = await inisialisasiFirebaseJikaPerlu();
  const { doc, updateDoc } = sdk.fsMod;
  await updateDoc(doc(db, namaKoleksi, id), patch);
  stateMemori[namaKoleksi] = (stateMemori[namaKoleksi] || []).map(item =>
    item.id === id ? { ...item, ...patch } : item
  );
  return (stateMemori[namaKoleksi] || []).find(item => item.id === id) || null;
}

async function dbDelete(namaKoleksi, id) {
  if (IS_PREVIEW) {
    stateMemori[namaKoleksi] = (stateMemori[namaKoleksi] || []).filter(item => item.id !== id);
    return true;
  }
  const { db, sdk } = await inisialisasiFirebaseJikaPerlu();
  const { doc, deleteDoc } = sdk.fsMod;
  await deleteDoc(doc(db, namaKoleksi, id));
  stateMemori[namaKoleksi] = (stateMemori[namaKoleksi] || []).filter(item => item.id !== id);
  return true;
}

async function catatTransaksiStokAtomik(inputTrx) {
  const jumlah = Number(inputTrx.jumlah || 0);
  if (!Number.isFinite(jumlah) || jumlah <= 0) {
    throw new Error("Jumlah transaksi harus lebih besar dari 0.");
  }
  if (!inputTrx.barangId) {
    throw new Error("Pilih barang terlebih dahulu.");
  }
  if (!inputTrx.tanggalTransaksi) {
    throw new Error("Tanggal transaksi wajib diisi.");
  }

  const pencatatId = (penggunaAktif && penggunaAktif.id) ? penggunaAktif.id : "admin";

  if (IS_PREVIEW) {
    const brg = (stateMemori.data_barang || []).find(b => b.id === inputTrx.barangId);
    if (!brg) throw new Error("Data barang tidak ditemukan.");
    const stokSebelum = Number(brg.stokSaatIni || 0);
    const stokSesudah = inputTrx.jenisTransaksi === "Masuk"
      ? stokSebelum + jumlah
      : stokSebelum - jumlah;
    if (stokSesudah < 0) {
      throw new Error(`Stok tidak mencukupi. Stok tersedia: ${stokSebelum} ${brg.satuan || "unit"}.`);
    }
    brg.stokSaatIni = stokSesudah;
    const trx = {
      id: buatIdUnik(),
      dibuat: new Date().toISOString(),
      jenisTransaksi: inputTrx.jenisTransaksi,
      tanggalTransaksi: inputTrx.tanggalTransaksi,
      nomorReferensi: inputTrx.nomorReferensi || "",
      barangId: brg.id,
      jumlah,
      stokSebelum,
      stokSesudah,
      pihakTerkait: inputTrx.pihakTerkait || "",
      catatan: inputTrx.catatan || "",
      dicatatOlehId: pencatatId
    };
    stateMemori.transaksi_stok = [trx, ...(stateMemori.transaksi_stok || [])];
    return trx;
  }

  const { db, sdk } = await inisialisasiFirebaseJikaPerlu();
  const { doc, runTransaction } = sdk.fsMod;
  const brgRef = doc(db, COLLECTIONS.DATA_BARANG, inputTrx.barangId);
  const trxId = buatIdUnik();
  const trxRef = doc(db, COLLECTIONS.TRANSAKSI_STOK, trxId);

  const hasilTrx = await runTransaction(db, async transaction => {
    const snap = await transaction.get(brgRef);
    if (!snap.exists()) {
      throw new Error("Data barang tidak ditemukan di Firestore.");
    }
    const brgData = snap.data();
    const stokSebelum = Number(brgData.stokSaatIni || 0);
    const stokSesudah = inputTrx.jenisTransaksi === "Masuk"
      ? stokSebelum + jumlah
      : stokSebelum - jumlah;

    if (stokSesudah < 0) {
      throw new Error(`Stok tidak mencukupi. Stok tersedia: ${stokSebelum} ${brgData.satuan || "unit"}.`);
    }

    transaction.update(brgRef, { stokSaatIni: stokSesudah });
    const trxDoc = {
      id: trxId,
      dibuat: new Date().toISOString(),
      jenisTransaksi: inputTrx.jenisTransaksi,
      tanggalTransaksi: inputTrx.tanggalTransaksi,
      nomorReferensi: inputTrx.nomorReferensi || "",
      barangId: inputTrx.barangId,
      jumlah,
      stokSebelum,
      stokSesudah,
      pihakTerkait: inputTrx.pihakTerkait || "",
      catatan: inputTrx.catatan || "",
      dicatatOlehId: pencatatId
    };
    transaction.set(trxRef, trxDoc);
    return trxDoc;
  });

  stateMemori.data_barang = (stateMemori.data_barang || []).map(b =>
    b.id === inputTrx.barangId ? { ...b, stokSaatIni: hasilTrx.stokSesudah } : b
  );
  stateMemori.transaksi_stok = [hasilTrx, ...(stateMemori.transaksi_stok || [])];
  return hasilTrx;
}

// ===== BLOK: DNC_AUTH =====
let penggunaAktif = null;

function perbaruiTampilanPengguna() {
  const nama = (penggunaAktif && penggunaAktif.namaLengkap) ? penggunaAktif.namaLengkap : "Admin";
  const role = (penggunaAktif && penggunaAktif.role) ? penggunaAktif.role : "Admin";
  const elDesktop = document.getElementById("dnc-nama-pengguna-desktop");
  const elRole = document.getElementById("dnc-role-pengguna-desktop");
  const elHp = document.getElementById("dnc-nama-pengguna-hp");
  if (elDesktop) elDesktop.textContent = nama;
  if (elRole) elRole.textContent = role.toUpperCase();
  if (elHp) elHp.textContent = nama;
}

function tampilkanAreaAplikasi(profil) {
  penggunaAktif = profil;
  perbaruiTampilanPengguna();
  document.getElementById("dnc-halaman-login").classList.add("dnc-disembunyikan");
  document.getElementById("dnc-kerangka-aplikasi").classList.remove("dnc-disembunyikan");
  pindahMenu("DNC-M1");
}

function tampilkanHalamanLogin() {
  penggunaAktif = null;
  document.getElementById("dnc-kerangka-aplikasi").classList.add("dnc-disembunyikan");
  document.getElementById("dnc-halaman-login").classList.remove("dnc-disembunyikan");
}

async function prosesLogin(email, password) {
  if (!email || !password) {
    throw new Error("Email dan password wajib diisi.");
  }

  if (IS_PREVIEW) {
    const akun = (stateMemori.pengguna || []).find(p => teks(p.email).trim() === teks(email).trim());
    const profil = akun || {
      id: "usr_admin_01",
      email,
      namaLengkap: "Raka Pratama",
      role: "Admin",
      statusAktif: true
    };
    if (profil.statusAktif === false) {
      throw new Error("Akun pengguna sedang nonaktif.");
    }
    tampilkanAreaAplikasi(profil);
    return;
  }

  const { auth, db, sdk } = await inisialisasiFirebaseJikaPerlu();
  const { signInWithEmailAndPassword } = sdk.authMod;
  const { doc, getDoc } = sdk.fsMod;

  const cred = await signInWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;
  const userSnap = await getDoc(doc(db, COLLECTIONS.PENGGUNA, uid));

  if (userSnap.exists()) {
    const dataProfil = userSnap.data();
    if (dataProfil.statusAktif === false) {
      await sdk.authMod.signOut(auth);
      throw new Error("Akun pengguna ini dinonaktifkan.");
    }
    tampilkanAreaAplikasi({
      id: uid,
      email: dataProfil.email || cred.user.email || email,
      namaLengkap: dataProfil.namaLengkap || cred.user.email || "Admin",
      role: dataProfil.role || "Admin",
      statusAktif: true
    });
  } else {
    tampilkanAreaAplikasi({
      id: uid,
      email: cred.user.email || email,
      namaLengkap: cred.user.displayName || "Admin",
      role: "Admin",
      statusAktif: true
    });
  }
}

async function keluarAplikasi() {
  if (!IS_PREVIEW && _fbAuth && _fbSdk) {
    try {
      await _fbSdk.authMod.signOut(_fbAuth);
    } catch (_) {}
  }
  tampilkanHalamanLogin();
}

// ===== BLOK: DNC_M1_DASHBOARD =====
let _grafikKategori = null;
let _grafikMutasi = null;

function statusStokBarang(brg) {
  const stok = Number(brg.stokSaatIni || 0);
  const min = Number(brg.stokMinimum || 0);
  if (stok <= 0) return { key: "habis", label: "Habis", kelas: "dnc-badge-habis" };
  if (stok <= min) return { key: "menipis", label: "Menipis", kelas: "dnc-badge-menipis" };
  return { key: "aman", label: "Aman", kelas: "dnc-badge-aman" };
}

async function muatDashboard(paksa = false) {
  if (!paksa && sudahDimuat["DNC-M1"]) return;

  const [kategoriList, barangList, trxList] = await Promise.all([
    dbList(COLLECTIONS.KATEGORI_BARANG),
    dbList(COLLECTIONS.DATA_BARANG),
    dbList(COLLECTIONS.TRANSAKSI_STOK, { limit: 100 })
  ]);

  const mapKat = Object.fromEntries(kategoriList.map(k => [k.id, k.namaKategori]));
  const bulanIni = bulanTahunSekarang();

  const totalJenis = barangList.length;
  const totalUnit = barangList.reduce((acc, b) => acc + Number(b.stokSaatIni || 0), 0);
  const barangMenipis = barangList.filter(b => {
    const st = statusStokBarang(b).key;
    return st === "menipis" || st === "habis";
  });
  const trxBulanIni = trxList.filter(t => String(t.tanggalTransaksi || "").startsWith(bulanIni)).length;

  document.getElementById("dnc-kpi-jenis-barang").textContent = String(totalJenis);
  document.getElementById("dnc-kpi-total-stok").textContent = String(totalUnit);
  document.getElementById("dnc-kpi-stok-menipis").textContent = String(barangMenipis.length);
  document.getElementById("dnc-kpi-transaksi-bulan").textContent = String(trxBulanIni);

  const kolomPeringatan = [
    { label: "Kode Barang" },
    { label: "Nama Barang" },
    { label: "Kategori" },
    { label: "Stok Saat Ini" },
    { label: "Stok Minimum" },
    { label: "Status" },
    { label: "Aksi Cepat", isAction: true }
  ];

  const rowsPeringatan = barangMenipis.map(b => {
    const st = statusStokBarang(b);
    return [
      `<strong>${esc(b.kodeBarang)}</strong>`,
      esc(b.namaBarang),
      esc(mapKat[b.kategoriId] || "-"),
      `${esc(b.stokSaatIni)} ${esc(b.satuan || "")}`,
      `${esc(b.stokMinimum)} ${esc(b.satuan || "")}`,
      `<span class="dnc-badge ${st.kelas}">${esc(st.label)}</span>`,
      `<div class="dnc-aksi-baris">
        <button type="button" class="dnc-tombol dnc-tombol-utama dnc-tombol-kecil dnc-aksi-cepat-masuk" data-id="${esc(b.id)}">Catat Masuk</button>
      </div>`
    ];
  });

  renderTabelDnc("dnc-tbody-peringatan", kolomPeringatan, rowsPeringatan, "Belum ada data barang dengan stok menipis atau habis");

  document.querySelectorAll(".dnc-aksi-cepat-masuk").forEach(btn => {
    btn.onclick = async () => {
      const idBarang = btn.getAttribute("data-id");
      pindahMenu("DNC-M3");
      await muatBarangMasuk(false);
      const sel = document.getElementById("dnc-masuk-barang");
      if (sel) sel.value = idBarang;
      const inpJumlah = document.getElementById("dnc-masuk-jumlah");
      if (inpJumlah) inpJumlah.focus();
    };
  });

  try {
    const Chart = await muatChartJs();
    const stokPerKategori = {};
    barangList.forEach(b => {
      const namaKat = mapKat[b.kategoriId] || "Tanpa Kategori";
      stokPerKategori[namaKat] = (stokPerKategori[namaKat] || 0) + Number(b.stokSaatIni || 0);
    });

    const ctxKat = document.getElementById("dnc-grafik-kategori");
    if (ctxKat) {
      if (_grafikKategori) _grafikKategori.destroy();
      const labelsKat = Object.keys(stokPerKategori);
      const dataKat = Object.values(stokPerKategori);
      _grafikKategori = new Chart(ctxKat, {
        type: "doughnut",
        data: {
          labels: labelsKat.length ? labelsKat : ["Belum ada data"],
          datasets: [{
            data: dataKat.length ? dataKat : [0],
            backgroundColor: ["#0D9488", "#14B8A6", "#F59E0B", "#0F766E", "#5EEAD4"]
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } }
        }
      });
    }

    const mutasiPerTanggal = {};
    [...trxList].reverse().slice(-7).forEach(t => {
      const tgl = formatTanggal(t.tanggalTransaksi);
      if (!mutasiPerTanggal[tgl]) mutasiPerTanggal[tgl] = { masuk: 0, keluar: 0 };
      if (t.jenisTransaksi === "Masuk") mutasiPerTanggal[tgl].masuk += Number(t.jumlah || 0);
      if (t.jenisTransaksi === "Keluar") mutasiPerTanggal[tgl].keluar += Number(t.jumlah || 0);
    });

    const ctxMut = document.getElementById("dnc-grafik-mutasi");
    if (ctxMut) {
      if (_grafikMutasi) _grafikMutasi.destroy();
      const labelsTgl = Object.keys(mutasiPerTanggal);
      _grafikMutasi = new Chart(ctxMut, {
        type: "bar",
        data: {
          labels: labelsTgl.length ? labelsTgl : ["Belum ada data"],
          datasets: [
            {
              label: "Barang Masuk",
              data: labelsTgl.map(k => mutasiPerTanggal[k].masuk),
              backgroundColor: "#0D9488",
              borderRadius: 6
            },
            {
              label: "Barang Keluar",
              data: labelsTgl.map(k => mutasiPerTanggal[k].keluar),
              backgroundColor: "#F59E0B",
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } },
          scales: { y: { beginAtZero: true } }
        }
      });
    }
  } catch (_) {}

  sudahDimuat["DNC-M1"] = true;
}

// ===== BLOK: DNC_M2_DATA_BARANG_KATEGORI =====
function isiDropdownKategori() {
  const selFilter = document.getElementById("dnc-filter-kategori");
  if (!selFilter) return;
  const nilaiSekarang = selFilter.value;
  selFilter.innerHTML = `<option value="">Semua Kategori</option>` +
    (stateMemori.kategori_barang || []).map(k =>
      `<option value="${esc(k.id)}">${esc(k.namaKategori)}</option>`
    ).join("");
  selFilter.value = nilaiSekarang;
}

function renderTabelBarangTersaring() {
  const q = teks(document.getElementById("dnc-cari-barang")?.value || "").trim();
  const katFilter = document.getElementById("dnc-filter-kategori")?.value || "";
  const statusFilter = document.getElementById("dnc-filter-status-stok")?.value || "";

  const mapKat = Object.fromEntries((stateMemori.kategori_barang || []).map(k => [k.id, k.namaKategori]));

  const hasil = (stateMemori.data_barang || []).filter(b => {
    if (katFilter && b.kategoriId !== katFilter) return false;
    if (statusFilter && statusStokBarang(b).key !== statusFilter) return false;
    if (q) {
      const cocokKode = teks(b.kodeBarang).includes(q);
      const cocokNama = teks(b.namaBarang).includes(q);
      const cocokLokasi = teks(b.lokasiSimpan).includes(q);
      if (!cocokKode && !cocokNama && !cocokLokasi) return false;
    }
    return true;
  });

  const infoEl = document.getElementById("dnc-info-jumlah-barang");
  if (infoEl) infoEl.textContent = `${hasil.length} data`;

  const kolom = [
    { label: "Kode Barang" },
    { label: "Nama Barang" },
    { label: "Kategori" },
    { label: "Satuan" },
    { label: "Stok Saat Ini" },
    { label: "Stok Minimum" },
    { label: "Harga Satuan" },
    { label: "Lokasi Simpan" },
    { label: "Aksi", isAction: true }
  ];

  const rows = hasil.map(b => {
    const st = statusStokBarang(b);
    return [
      `<strong>${esc(b.kodeBarang)}</strong>`,
      `${esc(b.namaBarang)} <span class="dnc-badge ${st.kelas}">${esc(st.label)}</span>`,
      esc(mapKat[b.kategoriId] || "-"),
      esc(b.satuan),
      `<strong>${esc(b.stokSaatIni)}</strong>`,
      esc(b.stokMinimum),
      esc(formatRupiah(b.hargaSatuan)),
      esc(b.lokasiSimpan || "-"),
      `<div class="dnc-aksi-baris">
        <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil dnc-edit-barang" data-id="${esc(b.id)}">Ubah</button>
        <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil dnc-hapus-barang" data-id="${esc(b.id)}">Hapus</button>
      </div>`
    ];
  });

  renderTabelDnc("dnc-tbody-barang", kolom, rows, "Belum ada data");

  document.querySelectorAll(".dnc-edit-barang").forEach(btn => {
    btn.onclick = () => bukaFormBarang(btn.getAttribute("data-id"));
  });
  document.querySelectorAll(".dnc-hapus-barang").forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute("data-id");
      const brg = (stateMemori.data_barang || []).find(x => x.id === id);
      bukaKonfirmasi(`Hapus barang "${brg ? brg.namaBarang : id}"?`, async () => {
        if (cekRelasiDipakai(COLLECTIONS.TRANSAKSI_STOK, "barangId", id)) {
          throw new Error("Barang tidak dapat dihapus karena sudah memiliki riwayat transaksi stok.");
        }
        await dbDelete(COLLECTIONS.DATA_BARANG, id);
        sudahDimuat["DNC-M1"] = false;
        renderTabelBarangTersaring();
        tampilkanToast("Data barang berhasil dihapus.");
      });
    };
  });
}

function renderTabelKategori() {
  const kolom = [
    { label: "Kode Kategori" },
    { label: "Nama Kategori" },
    { label: "Keterangan" },
    { label: "Aksi", isAction: true }
  ];

  const rows = (stateMemori.kategori_barang || []).map(k => [
    `<strong>${esc(k.kodeKategori)}</strong>`,
    esc(k.namaKategori),
    esc(k.keterangan || "-"),
    `<div class="dnc-aksi-baris">
      <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil dnc-edit-kategori" data-id="${esc(k.id)}">Ubah</button>
      <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil dnc-hapus-kategori" data-id="${esc(k.id)}">Hapus</button>
    </div>`
  ]);

  renderTabelDnc("dnc-tbody-kategori", kolom, rows, "Belum ada data");

  document.querySelectorAll(".dnc-edit-kategori").forEach(btn => {
    btn.onclick = () => bukaFormKategori(btn.getAttribute("data-id"));
  });
  document.querySelectorAll(".dnc-hapus-kategori").forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute("data-id");
      const kat = (stateMemori.kategori_barang || []).find(x => x.id === id);
      bukaKonfirmasi(`Hapus kategori "${kat ? kat.namaKategori : id}"?`, async () => {
        if (cekRelasiDipakai(COLLECTIONS.DATA_BARANG, "kategoriId", id)) {
          throw new Error("Kategori tidak dapat dihapus karena masih digunakan pada data barang.");
        }
        await dbDelete(COLLECTIONS.KATEGORI_BARANG, id);
        isiDropdownKategori();
        renderTabelKategori();
        tampilkanToast("Kategori barang berhasil dihapus.");
      });
    };
  });
}

function bukaFormKategori(idEdit = "") {
  const dataLama = idEdit ? (stateMemori.kategori_barang || []).find(k => k.id === idEdit) : null;
  bukaModalFormDnc({
    judul: dataLama ? "Ubah Kategori Barang" : "Tambah Kategori Barang",
    fields: [
      { name: "kodeKategori", label: "Kode Kategori", type: "text", value: dataLama?.kodeKategori || "", placeholder: "Contoh: KAT-001" },
      { name: "namaKategori", label: "Nama Kategori", type: "text", value: dataLama?.namaKategori || "", placeholder: "Nama kategori" },
      { name: "keterangan", label: "Keterangan", type: "text", value: dataLama?.keterangan || "", placeholder: "Keterangan opsional" }
    ],
    onSubmit: async data => {
      if (!data.kodeKategori || !data.namaKategori) {
        throw new Error("Kode kategori dan nama kategori wajib diisi.");
      }
      if (cekDuplikatField(COLLECTIONS.KATEGORI_BARANG, "kodeKategori", data.kodeKategori, idEdit)) {
        throw new Error("Kode kategori sudah digunakan.");
      }
      if (cekDuplikatField(COLLECTIONS.KATEGORI_BARANG, "namaKategori", data.namaKategori, idEdit)) {
        throw new Error("Nama kategori sudah digunakan.");
      }
      if (dataLama) {
        await dbUpdate(COLLECTIONS.KATEGORI_BARANG, idEdit, data);
        tampilkanToast("Kategori barang diperbarui.");
      } else {
        await dbCreate(COLLECTIONS.KATEGORI_BARANG, data);
        tampilkanToast("Kategori barang ditambahkan.");
      }
      sudahDimuat["DNC-M1"] = false;
      isiDropdownKategori();
      renderTabelKategori();
      renderTabelBarangTersaring();
    }
  });
}

async function bukaFormBarang(idEdit = "") {
  if (!(stateMemori.kategori_barang || []).length) {
    try {
      await dbList(COLLECTIONS.KATEGORI_BARANG);
      isiDropdownKategori();
    } catch (_) {}
  }

  const daftarKat = stateMemori.kategori_barang || [];
  const dataLama = idEdit ? (stateMemori.data_barang || []).find(b => b.id === idEdit) : null;
  const opsiKat = daftarKat.length
    ? daftarKat.map(k => ({
        value: k.id,
        label: k.kodeKategori ? `${k.kodeKategori} - ${k.namaKategori}` : k.namaKategori
      }))
    : [{ value: "", label: "Belum ada kategori (tambah kategori dulu)" }];

  const nilaiKategoriAwal = dataLama?.kategoriId || (daftarKat.length ? opsiKat[0].value : "");

  bukaModalFormDnc({
    judul: dataLama ? "Ubah Data Barang" : "Tambah Data Barang",
    fields: [
      { name: "kodeBarang", label: "Kode Barang", type: "text", value: dataLama?.kodeBarang || "", placeholder: "Contoh: BRG-001" },
      { name: "namaBarang", label: "Nama Barang", type: "text", value: dataLama?.namaBarang || "", placeholder: "Nama barang" },
      { name: "kategoriId", label: "Kategori", type: "select", value: nilaiKategoriAwal, options: opsiKat },
      { name: "satuan", label: "Satuan", type: "text", value: dataLama?.satuan || "", placeholder: "unit, pcs, box, rim" },
      { name: "stokSaatIni", label: "Stok Saat Ini", type: "number", min: 0, step: 1, value: dataLama?.stokSaatIni ?? 0 },
      { name: "stokMinimum", label: "Stok Minimum", type: "number", min: 0, step: 1, value: dataLama?.stokMinimum ?? 0 },
      { name: "hargaSatuan", label: "Harga Satuan", type: "number", min: 0, step: 1, value: dataLama?.hargaSatuan ?? 0 },
      { name: "lokasiSimpan", label: "Lokasi Simpan", type: "text", value: dataLama?.lokasiSimpan || "", placeholder: "Contoh: Rak A-01" }
    ],
    onSubmit: async data => {
      if (!data.kodeBarang || !data.namaBarang || !data.satuan) {
        throw new Error("Kode barang, nama barang, dan satuan wajib diisi.");
      }
      if (!data.kategoriId || !daftarKat.some(k => k.id === data.kategoriId)) {
        throw new Error("Pilih kategori barang yang valid. Jika belum ada, tambahkan kategori terlebih dahulu.");
      }
      if (Number(data.stokSaatIni) < 0 || Number(data.stokMinimum) < 0 || Number(data.hargaSatuan) < 0) {
        throw new Error("Nilai stok dan harga tidak boleh kurang dari 0.");
      }
      if (cekDuplikatField(COLLECTIONS.DATA_BARANG, "kodeBarang", data.kodeBarang, idEdit)) {
        throw new Error("Kode barang sudah terdaftar. Gunakan kode yang unik.");
      }
      if (dataLama) {
        await dbUpdate(COLLECTIONS.DATA_BARANG, idEdit, data);
        tampilkanToast("Data barang diperbarui.");
      } else {
        await dbCreate(COLLECTIONS.DATA_BARANG, data);
        tampilkanToast("Data barang ditambahkan.");
      }
      sudahDimuat["DNC-M1"] = false;
      renderTabelBarangTersaring();
    }
  });
}

async function muatDataBarangKategori(paksa = false) {
  if (!paksa && sudahDimuat["DNC-M2"]) {
    renderTabelBarangTersaring();
    renderTabelKategori();
    return;
  }
  await Promise.all([
    dbList(COLLECTIONS.KATEGORI_BARANG),
    dbList(COLLECTIONS.DATA_BARANG)
  ]);
  isiDropdownKategori();
  renderTabelBarangTersaring();
  renderTabelKategori();
  sudahDimuat["DNC-M2"] = true;
}

// ===== BLOK: DNC_M3_BARANG_MASUK =====
function isiDropdownBarang(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const nilaiLama = sel.value;
  sel.innerHTML = `<option value="">Pilih barang</option>` +
    (stateMemori.data_barang || []).map(b =>
      `<option value="${esc(b.id)}">${esc(b.kodeBarang)} - ${esc(b.namaBarang)} (Stok: ${esc(b.stokSaatIni)} ${esc(b.satuan || "")})</option>`
    ).join("");
  if (nilaiLama) sel.value = nilaiLama;
}

function renderRiwayatMasuk() {
  const dari = document.getElementById("dnc-masuk-filter-dari")?.value || "";
  const sampai = document.getElementById("dnc-masuk-filter-sampai")?.value || "";
  const q = teks(document.getElementById("dnc-masuk-cari")?.value || "").trim();

  const mapBarang = Object.fromEntries((stateMemori.data_barang || []).map(b => [b.id, b.namaBarang]));

  const list = (stateMemori.transaksi_stok || []).filter(t => {
    if (t.jenisTransaksi !== "Masuk") return false;
    const tgl = String(t.tanggalTransaksi || "");
    if (dari && tgl < dari) return false;
    if (sampai && tgl > sampai) return false;
    if (q) {
      const namaBrg = teks(mapBarang[t.barangId] || "");
      const cocok = namaBrg.includes(q) || teks(t.nomorReferensi).includes(q) || teks(t.pihakTerkait).includes(q) || teks(t.catatan).includes(q);
      if (!cocok) return false;
    }
    return true;
  });

  const infoEl = document.getElementById("dnc-info-jumlah-masuk");
  if (infoEl) infoEl.textContent = `${list.length} transaksi`;

  const kolom = [
    { label: "Tanggal" },
    { label: "No. Referensi" },
    { label: "Barang" },
    { label: "Jumlah" },
    { label: "Stok Sebelum" },
    { label: "Stok Sesudah" },
    { label: "Pemasok" },
    { label: "Catatan" }
  ];

  const rows = list.map(t => [
    esc(formatTanggal(t.tanggalTransaksi)),
    esc(t.nomorReferensi || "-"),
    esc(mapBarang[t.barangId] || "-"),
    `<span class="dnc-badge dnc-badge-masuk">+${esc(t.jumlah)}</span>`,
    esc(t.stokSebelum),
    `<strong>${esc(t.stokSesudah)}</strong>`,
    esc(t.pihakTerkait || "-"),
    esc(t.catatan || "-")
  ]);

  renderTabelDnc("dnc-tbody-masuk", kolom, rows, "Belum ada data");
}

async function muatBarangMasuk(paksa = false) {
  if (!paksa && sudahDimuat["DNC-M3"]) {
    isiDropdownBarang("dnc-masuk-barang");
    renderRiwayatMasuk();
    return;
  }
  await Promise.all([
    dbList(COLLECTIONS.DATA_BARANG),
    dbList(COLLECTIONS.TRANSAKSI_STOK, { limit: 100 })
  ]);
  const tglInput = document.getElementById("dnc-masuk-tanggal");
  if (tglInput && !tglInput.value) tglInput.value = tanggalHariIniIso();
  isiDropdownBarang("dnc-masuk-barang");
  renderRiwayatMasuk();
  sudahDimuat["DNC-M3"] = true;
}

// ===== BLOK: DNC_M4_BARANG_KELUAR =====
function renderRiwayatKeluar() {
  const dari = document.getElementById("dnc-keluar-filter-dari")?.value || "";
  const sampai = document.getElementById("dnc-keluar-filter-sampai")?.value || "";
  const q = teks(document.getElementById("dnc-keluar-cari")?.value || "").trim();

  const mapBarang = Object.fromEntries((stateMemori.data_barang || []).map(b => [b.id, b.namaBarang]));

  const list = (stateMemori.transaksi_stok || []).filter(t => {
    if (t.jenisTransaksi !== "Keluar") return false;
    const tgl = String(t.tanggalTransaksi || "");
    if (dari && tgl < dari) return false;
    if (sampai && tgl > sampai) return false;
    if (q) {
      const namaBrg = teks(mapBarang[t.barangId] || "");
      const cocok = namaBrg.includes(q) || teks(t.nomorReferensi).includes(q) || teks(t.pihakTerkait).includes(q) || teks(t.catatan).includes(q);
      if (!cocok) return false;
    }
    return true;
  });

  const infoEl = document.getElementById("dnc-info-jumlah-keluar");
  if (infoEl) infoEl.textContent = `${list.length} transaksi`;

  const kolom = [
    { label: "Tanggal" },
    { label: "No. Referensi" },
    { label: "Barang" },
    { label: "Jumlah" },
    { label: "Stok Sebelum" },
    { label: "Stok Sesudah" },
    { label: "Penerima / Unit" },
    { label: "Catatan" }
  ];

  const rows = list.map(t => [
    esc(formatTanggal(t.tanggalTransaksi)),
    esc(t.nomorReferensi || "-"),
    esc(mapBarang[t.barangId] || "-"),
    `<span class="dnc-badge dnc-badge-keluar">-${esc(t.jumlah)}</span>`,
    esc(t.stokSebelum),
    `<strong>${esc(t.stokSesudah)}</strong>`,
    esc(t.pihakTerkait || "-"),
    esc(t.catatan || "-")
  ]);

  renderTabelDnc("dnc-tbody-keluar", kolom, rows, "Belum ada data");
}

async function muatBarangKeluar(paksa = false) {
  if (!paksa && sudahDimuat["DNC-M4"]) {
    isiDropdownBarang("dnc-keluar-barang");
    renderRiwayatKeluar();
    return;
  }
  await Promise.all([
    dbList(COLLECTIONS.DATA_BARANG),
    dbList(COLLECTIONS.TRANSAKSI_STOK, { limit: 100 })
  ]);
  const tglInput = document.getElementById("dnc-keluar-tanggal");
  if (tglInput && !tglInput.value) tglInput.value = tanggalHariIniIso();
  isiDropdownBarang("dnc-keluar-barang");
  renderRiwayatKeluar();
  sudahDimuat["DNC-M4"] = true;
}

// ===== BLOK: DNC_M5_RIWAYAT_DAN_PENGGUNA =====
function isiDropdownRiwayatBarang() {
  const sel = document.getElementById("dnc-riwayat-barang");
  if (!sel) return;
  const nilaiLama = sel.value;
  sel.innerHTML = `<option value="">Semua Barang</option>` +
    (stateMemori.data_barang || []).map(b =>
      `<option value="${esc(b.id)}">${esc(b.namaBarang)}</option>`
    ).join("");
  if (nilaiLama) sel.value = nilaiLama;
}

function renderRiwayatGabungan() {
  const jenis = document.getElementById("dnc-riwayat-jenis")?.value || "";
  const barangId = document.getElementById("dnc-riwayat-barang")?.value || "";
  const q = teks(document.getElementById("dnc-riwayat-cari")?.value || "").trim();

  const mapBarang = Object.fromEntries((stateMemori.data_barang || []).map(b => [b.id, b.namaBarang]));
  const mapUser = Object.fromEntries((stateMemori.pengguna || []).map(p => [p.id, p.namaLengkap || p.email]));

  const list = (stateMemori.transaksi_stok || []).filter(t => {
    if (jenis && t.jenisTransaksi !== jenis) return false;
    if (barangId && t.barangId !== barangId) return false;
    if (q) {
      const namaBrg = teks(mapBarang[t.barangId] || "");
      const namaUser = teks(mapUser[t.dicatatOlehId] || t.dicatatOlehId || "");
      const cocok = namaBrg.includes(q) || namaUser.includes(q) || teks(t.pihakTerkait).includes(q) || teks(t.nomorReferensi).includes(q);
      if (!cocok) return false;
    }
    return true;
  });

  const infoEl = document.getElementById("dnc-info-jumlah-riwayat");
  if (infoEl) infoEl.textContent = `${list.length} mutasi`;

  const kolom = [
    { label: "Tanggal" },
    { label: "Jenis" },
    { label: "Barang" },
    { label: "Jumlah" },
    { label: "Stok Sebelum" },
    { label: "Stok Sesudah" },
    { label: "Pihak Terkait" },
    { label: "Dicatat Oleh" }
  ];

  const rows = list.map(t => {
    const badgeKelas = t.jenisTransaksi === "Masuk" ? "dnc-badge-masuk" : "dnc-badge-keluar";
    const tanda = t.jenisTransaksi === "Masuk" ? "+" : "-";
    return [
      esc(formatTanggal(t.tanggalTransaksi)),
      `<span class="dnc-badge ${badgeKelas}">${esc(t.jenisTransaksi)}</span>`,
      esc(mapBarang[t.barangId] || "-"),
      `${tanda}${esc(t.jumlah)}`,
      esc(t.stokSebelum),
      `<strong>${esc(t.stokSesudah)}</strong>`,
      esc(t.pihakTerkait || "-"),
      esc(mapUser[t.dicatatOlehId] || t.dicatatOlehId || "-")
    ];
  });

  renderTabelDnc("dnc-tbody-riwayat", kolom, rows, "Belum ada data");
}

function renderTabelPengguna() {
  const kolom = [
    { label: "Nama Lengkap" },
    { label: "Email" },
    { label: "Role" },
    { label: "Status" },
    { label: "Aksi", isAction: true }
  ];

  const rows = (stateMemori.pengguna || []).map(p => {
    const aktif = p.statusAktif !== false;
    return [
      `<strong>${esc(p.namaLengkap)}</strong>`,
      esc(p.email),
      esc(p.role || "Admin"),
      `<span class="dnc-badge ${aktif ? "dnc-badge-aman" : "dnc-badge-habis"}">${aktif ? "Aktif" : "Nonaktif"}</span>`,
      `<div class="dnc-aksi-baris">
        <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil dnc-edit-pengguna" data-id="${esc(p.id)}">Ubah</button>
      </div>`
    ];
  });

  renderTabelDnc("dnc-tbody-pengguna", kolom, rows, "Belum ada data");

  document.querySelectorAll(".dnc-edit-pengguna").forEach(btn => {
    btn.onclick = () => bukaFormPengguna(btn.getAttribute("data-id"));
  });
}

function bukaFormPengguna(idEdit = "") {
  const dataLama = idEdit ? (stateMemori.pengguna || []).find(p => p.id === idEdit) : null;
  bukaModalFormDnc({
    judul: dataLama ? "Ubah Profil Pengguna" : "Tambah Profil Pengguna",
    fields: [
      { name: "namaLengkap", label: "Nama Lengkap", type: "text", value: dataLama?.namaLengkap || "", placeholder: "Nama lengkap pengguna" },
      { name: "email", label: "Email", type: "email", value: dataLama?.email || "", placeholder: "email@domain.com" },
      { name: "role", label: "Role", type: "select", value: dataLama?.role || "Admin", options: [{ value: "Admin", label: "Admin" }] },
      {
        name: "statusAktif",
        label: "Status Aktif",
        type: "select",
        value: dataLama ? String(dataLama.statusAktif !== false) : "true",
        options: [
          { value: "true", label: "Aktif" },
          { value: "false", label: "Nonaktif" }
        ]
      }
    ],
    onSubmit: async data => {
      if (!data.namaLengkap || !data.email) {
        throw new Error("Nama lengkap dan email wajib diisi.");
      }
      if (cekDuplikatField(COLLECTIONS.PENGGUNA, "email", data.email, idEdit)) {
        throw new Error("Email pengguna sudah terdaftar.");
      }
      const payload = {
        namaLengkap: data.namaLengkap,
        email: data.email,
        role: "Admin",
        statusAktif: data.statusAktif === "true"
      };
      if (dataLama) {
        await dbUpdate(COLLECTIONS.PENGGUNA, idEdit, payload);
        if (penggunaAktif && penggunaAktif.id === idEdit) {
          penggunaAktif = { ...penggunaAktif, ...payload };
          perbaruiTampilanPengguna();
        }
        tampilkanToast("Data pengguna diperbarui.");
      } else {
        await dbCreate(COLLECTIONS.PENGGUNA, payload);
        tampilkanToast("Profil pengguna ditambahkan.");
      }
      renderTabelPengguna();
    }
  });
}

async function muatRiwayatDanPengguna(paksa = false) {
  if (!paksa && sudahDimuat["DNC-M5"]) {
    isiDropdownRiwayatBarang();
    renderRiwayatGabungan();
    renderTabelPengguna();
    return;
  }
  await Promise.all([
    dbList(COLLECTIONS.DATA_BARANG),
    dbList(COLLECTIONS.TRANSAKSI_STOK, { limit: 100 }),
    dbList(COLLECTIONS.PENGGUNA)
  ]);
  isiDropdownRiwayatBarang();
  renderRiwayatGabungan();
  renderTabelPengguna();
  sudahDimuat["DNC-M5"] = true;
}

// ===== BLOK: DNC_BOOT =====
function pindahMenu(kodeMenu) {
  const semuaSection = document.querySelectorAll(".dnc-halaman-menu");
  semuaSection.forEach(sec => {
    sec.classList.toggle("dnc-disembunyikan", sec.id !== "menu-" + kodeMenu);
  });

  document.querySelectorAll(".dnc-nav-item[data-menu]").forEach(btn => {
    btn.classList.toggle("aktif", btn.getAttribute("data-menu") === kodeMenu);
  });

  document.querySelectorAll(".dnc-tab-hp[data-menu]").forEach(btn => {
    btn.classList.toggle("aktif", btn.getAttribute("data-menu") === kodeMenu);
  });

  const sheet = document.getElementById("dnc-sheet-lainnya");
  if (sheet) sheet.classList.remove("terbuka");

  if (kodeMenu === "DNC-M1") muatDashboard(false);
  else if (kodeMenu === "DNC-M2") muatDataBarangKategori(false);
  else if (kodeMenu === "DNC-M3") muatBarangMasuk(false);
  else if (kodeMenu === "DNC-M4") muatBarangKeluar(false);
  else if (kodeMenu === "DNC-M5") muatRiwayatDanPengguna(false);
}

function pasangDebounce(idInput, fn) {
  const el = document.getElementById(idInput);
  if (!el) return;
  let timer = null;
  el.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(fn, 250);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  if (IS_PREVIEW) {
    muatDataAwalPreview();
    const slotLogin = document.getElementById("dnc-preview-login-slot");
    if (slotLogin) {
      slotLogin.innerHTML = `<div class="dnc-banner-preview"><strong>Mode Preview</strong> — Uji coba aktif dengan data simulasi lokal. Klik Masuk untuk meninjau aplikasi.</div>`;
    }
    const slotApp = document.getElementById("dnc-preview-app-slot");
    if (slotApp) {
      slotApp.innerHTML = `<div class="dnc-banner-preview"><strong>Mode Preview</strong> — Perubahan data tersimpan di memori sesi ini (IS_PREVIEW = true).</div>`;
    }
  } else {
    try {
      const { auth, sdk } = await inisialisasiFirebaseJikaPerlu();
      sdk.authMod.onAuthStateChanged(auth, async user => {
        if (user) {
          const { db, sdk: fsMod } = await inisialisasiFirebaseJikaPerlu();
          const snap = await fsMod.fsMod.getDoc(fsMod.fsMod.doc(db, COLLECTIONS.PENGGUNA, user.uid));
          const profilDb = snap.exists() ? snap.data() : {};
          if (profilDb.statusAktif === false) {
            await sdk.authMod.signOut(auth);
            tampilkanHalamanLogin();
            return;
          }
          tampilkanAreaAplikasi({
            id: user.uid,
            email: profilDb.email || user.email || "",
            namaLengkap: profilDb.namaLengkap || user.email || "Admin",
            role: profilDb.role || "Admin",
            statusAktif: true
          });
        } else {
          tampilkanHalamanLogin();
        }
      });
    } catch (_) {}
  }

  document.getElementById("dnc-btn-toggle-password")?.addEventListener("click", e => {
    togglePassword("dnc-login-password", e.currentTarget);
  });

  document.getElementById("dnc-form-login")?.addEventListener("submit", async e => {
    e.preventDefault();
    const email = document.getElementById("dnc-login-email")?.value.trim() || "";
    const password = document.getElementById("dnc-login-password")?.value || "";
    const btn = document.getElementById("dnc-btn-masuk");
    await denganLoading(btn, "Memeriksa...", async () => {
      await prosesLogin(email, password);
    });
  });

  document.querySelectorAll(".dnc-btn-keluar").forEach(btn => {
    btn.addEventListener("click", keluarAplikasi);
  });

  document.querySelectorAll("[data-menu]").forEach(btn => {
    btn.addEventListener("click", () => {
      const kode = btn.getAttribute("data-menu");
      if (kode) pindahMenu(kode);
    });
  });

  document.getElementById("dnc-btn-buka-lainnya")?.addEventListener("click", () => {
    document.getElementById("dnc-sheet-lainnya")?.classList.add("terbuka");
  });

  document.getElementById("dnc-btn-tutup-lainnya")?.addEventListener("click", () => {
    document.getElementById("dnc-sheet-lainnya")?.classList.remove("terbuka");
  });

  document.getElementById("dnc-modal-close-x")?.addEventListener("click", tutupModalFormDnc);
  document.getElementById("dnc-modal-batal")?.addEventListener("click", tutupModalFormDnc);
  document.getElementById("dnc-form-dinamis")?.addEventListener("submit", async e => {
    e.preventDefault();
    if (_aksiSubmitModal) await _aksiSubmitModal();
  });

  document.getElementById("dnc-btn-refresh-m1")?.addEventListener("click", () => muatDashboard(true));
  document.getElementById("dnc-btn-refresh-m3")?.addEventListener("click", () => muatBarangMasuk(true));
  document.getElementById("dnc-btn-refresh-m4")?.addEventListener("click", () => muatBarangKeluar(true));

  document.getElementById("dnc-btn-tambah-kategori")?.addEventListener("click", () => bukaFormKategori(""));
  document.getElementById("dnc-btn-tambah-barang")?.addEventListener("click", async () => { await bukaFormBarang(""); });
  document.getElementById("dnc-filter-kategori")?.addEventListener("change", renderTabelBarangTersaring);
  document.getElementById("dnc-filter-status-stok")?.addEventListener("change", renderTabelBarangTersaring);
  pasangDebounce("dnc-cari-barang", renderTabelBarangTersaring);

  document.getElementById("dnc-form-barang-masuk")?.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = document.getElementById("dnc-btn-simpan-masuk");
    await denganLoading(btn, "Menyimpan...", async () => {
      await catatTransaksiStokAtomik({
        jenisTransaksi: "Masuk",
        tanggalTransaksi: document.getElementById("dnc-masuk-tanggal")?.value || "",
        nomorReferensi: document.getElementById("dnc-masuk-referensi")?.value.trim() || "",
        barangId: document.getElementById("dnc-masuk-barang")?.value || "",
        jumlah: Number(document.getElementById("dnc-masuk-jumlah")?.value || 0),
        pihakTerkait: document.getElementById("dnc-masuk-pihak")?.value.trim() || "",
        catatan: document.getElementById("dnc-masuk-catatan")?.value.trim() || ""
      });
      sudahDimuat["DNC-M1"] = false;
      sudahDimuat["DNC-M2"] = false;
      isiDropdownBarang("dnc-masuk-barang");
      renderRiwayatMasuk();
      document.getElementById("dnc-masuk-jumlah").value = "";
      document.getElementById("dnc-masuk-catatan").value = "";
      tampilkanToast("Barang masuk berhasil dicatat dan stok diperbarui.");
    });
  });

  document.getElementById("dnc-masuk-filter-dari")?.addEventListener("change", renderRiwayatMasuk);
  document.getElementById("dnc-masuk-filter-sampai")?.addEventListener("change", renderRiwayatMasuk);
  pasangDebounce("dnc-masuk-cari", renderRiwayatMasuk);

  document.getElementById("dnc-form-barang-keluar")?.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = document.getElementById("dnc-btn-simpan-keluar");
    await denganLoading(btn, "Menyimpan...", async () => {
      await catatTransaksiStokAtomik({
        jenisTransaksi: "Keluar",
        tanggalTransaksi: document.getElementById("dnc-keluar-tanggal")?.value || "",
        nomorReferensi: document.getElementById("dnc-keluar-referensi")?.value.trim() || "",
        barangId: document.getElementById("dnc-keluar-barang")?.value || "",
        jumlah: Number(document.getElementById("dnc-keluar-jumlah")?.value || 0),
        pihakTerkait: document.getElementById("dnc-keluar-pihak")?.value.trim() || "",
        catatan: document.getElementById("dnc-keluar-catatan")?.value.trim() || ""
      });
      sudahDimuat["DNC-M1"] = false;
      sudahDimuat["DNC-M2"] = false;
      isiDropdownBarang("dnc-keluar-barang");
      renderRiwayatKeluar();
      document.getElementById("dnc-keluar-jumlah").value = "";
      document.getElementById("dnc-keluar-catatan").value = "";
      tampilkanToast("Barang keluar berhasil dicatat dan stok diperbarui.");
    });
  });

  document.getElementById("dnc-keluar-filter-dari")?.addEventListener("change", renderRiwayatKeluar);
  document.getElementById("dnc-keluar-filter-sampai")?.addEventListener("change", renderRiwayatKeluar);
  pasangDebounce("dnc-keluar-cari", renderRiwayatKeluar);

  document.getElementById("dnc-btn-tambah-pengguna")?.addEventListener("click", () => bukaFormPengguna(""));
  document.getElementById("dnc-riwayat-jenis")?.addEventListener("change", renderRiwayatGabungan);
  document.getElementById("dnc-riwayat-barang")?.addEventListener("change", renderRiwayatGabungan);
  pasangDebounce("dnc-riwayat-cari", renderRiwayatGabungan);
});
// ===== AKHIR BLOK: DNC_BOOT =====
