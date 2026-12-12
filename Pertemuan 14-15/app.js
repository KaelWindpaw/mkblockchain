// app.js — dApp ComLedger: baca (P10) + tulis (P11) + event (P12) + dokumen IPFS (P14) + efek salju & serigala
// Contract: ComLedger (file ComLedger.sol). Ethers.js v6 dimuat di index.html SEBELUM file ini.
// Dimuat sebagai script biasa: TIDAK ada top-level await. Signer hanya diambil di dalam fungsi async.

const $ = (id) => document.getElementById(id);
const rp = (v) => "Rp " + new Intl.NumberFormat("id-ID").format(BigInt(v));
const sh = (a) => String(a).slice(0, 6) + "…" + String(a).slice(-4);
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const KATEGORI = ["Motherboard", "CPU", "RAM", "GPU", "PSU", "Storage", "Lainnya"];
const PERAN = ["Tidak ada", "Kasir", "Admin"];

// ---------- Elemen tampilan dokumen (P14) — didefinisikan di atas supaya tidak "elDokumen is not defined" ----------
const elDokumen = $("dokumen");
const elSimpanDokumen = $("elSimpanDokumen");

// ---------- Pengaturan yang berubah bila jaringan/deploy berubah ----------
const ID_JARINGAN = 11155111n;                       // 31337n = Hardhat Local. (Sepolia nanti: 11155111n)
const NAMA_JARINGAN = "Sepolia";    // (Sepolia nanti: "Sepolia")
const BLOK_AWAL_FEED = 12321530;                         // histori event dibaca mulai blok ini. (Sepolia nanti: nomor blok deploy)
const GATEWAY = "https://gateway.pinata.cloud/ipfs/";
const GATEWAY_2 = "https://ipfs.io/ipfs/";        // gateway kedua: bukti file tidak bergantung pada satu server
const GAYA_LINK = 'style="color:var(--beku);font-weight:600"';

// ---------- ABI — hanya yang ADA di ComLedger.sol ----------
const abi = [
  "function owner() view returns (address)",
  "function staffs(address) view returns (string name, uint8 role, bool active)",
  "function products(uint256) view returns (uint8 category, string name, uint256 price, uint256 stock, bool active)",
  "function accessories(uint256) view returns (string name, uint256 price, bool active)",
  "function statusTransaksi(uint256) view returns (uint8)",
  "function productCount() view returns (uint256)",
  "function accessoryCount() view returns (uint256)",
  "function sampleSeeded() view returns (bool)",
  "function getChainLength() view returns (uint256)",
  "function verifyChain() view returns (bool valid, uint256 firstInvalidIndex)",
  "function previewTotal(uint256 id, uint256 qty, uint256[] accIds) view returns (uint256)",
  "function getBlock(uint256 index) view returns (tuple(uint256 index, uint256 timestamp, tuple(string buyer, uint256 productId, string productName, uint256 quantity, string accessories, uint256 unitPrice, uint256 accessoryPrice, uint256 total, string seller, address recordedBy, uint256 stockBefore, uint256 stockAfter, string location, uint8 status, uint256 refBlock) sale, bytes32 prevHash, bytes32 hash))",
  "function recordSale(tuple(string buyer, uint256 productId, uint256 quantity, uint256[] accessoryIds, string location) input) returns (uint256)",
  "function refundSale(uint256 blockIndex) returns (uint256)",
  "function restock(uint256 id, uint256 amount)",
  "function addProduct(uint8 cat, string name, uint256 price, uint256 stock) returns (uint256)",
  "function addAccessory(string name, uint256 price) returns (uint256)",
  "function setProductPrice(uint256 id, uint256 price)",
  "function setProductActive(uint256 id, bool active)",
  "function seedSampleCatalog()",
  "function setStaff(address account, string name, uint8 role, bool active)",
  "function transferOwnership(address newOwner)",
  "event SaleRecorded(uint256 indexed transactionId, uint256 indexed productId, uint256 quantity, uint256 total)",
  "event SaleRefunded(uint256 indexed originalBlock, uint256 indexed refundBlock, address indexed by)",
  "event Restocked(uint256 indexed productId, uint256 amount, uint256 newStock)",
  "event PriceChanged(uint256 indexed productId, uint256 oldPrice, uint256 newPrice, address indexed by)",
  // --- [BARU P14] tiga baris ini HANYA ada setelah ComLedger.sol ditambah simpanDokumen dan di-deploy ulang ---
  "function dokumenTransaksi(uint256) view returns (string)",
  "function simpanDokumen(uint256 blockIndex, string cid)",
  "event DokumenDitautkan(uint256 indexed blockIndex, string cid, address indexed pelaku)",
];

// ---------- Koneksi ----------
const alamatKontrak = "0x5e780876daB912712A01026D76ECB508021f26dC"; // [SESUAIKAN: alamat hasil deploy ULANG ComLedger (P14)]
const provider = window.ethereum ? new ethers.BrowserProvider(window.ethereum) : null;
let kontrak = null;
try { if (provider) kontrak = new ethers.Contract(alamatKontrak, abi, provider); } catch (e) { console.error(e); }
let akunAktif = null, adalahOwner = false, peranStaf = 0;

function setStatusTx(el, tahap, pesan) { el.className = "tx tx-" + tahap; el.innerText = pesan; }

function pesanError(e) {
  if (e.code === 4001 || e.code === "ACTION_REJECTED") return "Transaksi dibatalkan pengguna.";
  const m = e.reason || e.shortMessage || (e.info && e.info.error && e.info.error.message) || e.message || "Gagal mengirim";
  return "Ditolak: " + String(m).replace("execution reverted: ", "").slice(0, 140);
}

// ===================== EFEK: SERIGALA =====================
const serigala = $("serigala"), gelembung = $("gelembung");
let timerSerigala;
function bicara(teks, kelas) {
  gelembung.textContent = teks;
  gelembung.classList.remove("pop"); void gelembung.offsetWidth; gelembung.classList.add("pop");
  serigala.classList.remove("melolong", "sedih");
  if (kelas) serigala.classList.add(kelas);
  clearTimeout(timerSerigala);
  timerSerigala = setTimeout(() => serigala.classList.remove("melolong", "sedih"), 2600);
}
function lolong(t) { bicara(t || "Awooo! Blok baru tercatat di rantai.", "melolong"); hujanSalju(60); }
function sedih(t) { bicara(t || "Grrr… permintaan ditolak.", "sedih"); }
serigala.tabIndex = 0;
serigala.onclick = () => lolong("Awooo! Aku menjaga buku besarmu.");
serigala.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") serigala.click(); };

// Mata serigala mengikuti kursor
document.addEventListener("mousemove", (e) => {
  const r = serigala.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy) || 1, k = Math.min(4.5, d / 40);
  [["pupilKiri", 72], ["pupilKanan", 128]].forEach(([id, cx]) => {
    $(id).setAttribute("cx", cx + (dx / d) * k);
    $(id).setAttribute("cy", 88 + (dy / d) * k);
  });
});

// ===================== EFEK: SALJU (canvas) =====================
const kanvas = $("salju"), ctx = kanvas.getContext("2d");
const kurangGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let serpih = [], mouseX = -999;
function ukuran() { kanvas.width = innerWidth; kanvas.height = innerHeight; }
function buatSerpih(y) { return { x: Math.random() * kanvas.width, y: y ?? Math.random() * kanvas.height, r: 1 + Math.random() * 3, v: 0.5 + Math.random() * 1.4, g: Math.random() * 6.28 }; }
function hujanSalju(n) { if (kurangGerak) return; for (let i = 0; i < n; i++) { const s = buatSerpih(-10); s.v += 2; serpih.push(s); } }
function putarSalju() {
  ctx.clearRect(0, 0, kanvas.width, kanvas.height);
  ctx.fillStyle = "rgba(245,249,255,.85)";
  serpih.forEach((s) => {
    s.g += 0.02; s.y += s.v; s.x += Math.sin(s.g) * 0.6;
    const jarak = s.x - mouseX; if (Math.abs(jarak) < 70) s.x += Math.sign(jarak) * 1.2; // menghindar kursor
    if (s.y > kanvas.height + 5) { s.y = -5; s.x = Math.random() * kanvas.width; if (s.v > 2.2) s.v = 0.5 + Math.random() * 1.4; }
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
  });
  requestAnimationFrame(putarSalju);
}
ukuran(); addEventListener("resize", ukuran);
addEventListener("mousemove", (e) => { mouseX = e.clientX; });
if (!kurangGerak) { for (let i = 0; i < 110; i++) serpih.push(buatSerpih()); putarSalju(); }

// ===================== EFEK: riak tombol & kartu muncul =====================
document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement("span");
  s.className = "ripple"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(s); setTimeout(() => s.remove(), 650);
});
const pengamat = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("muncul"); pengamat.unobserve(x.target); } }), { threshold: 0.08 });
document.querySelectorAll(".card").forEach((c) => pengamat.observe(c));
function animasiAngka(el, akhir) {
  const n = Number(akhir); if (!Number.isFinite(n) || kurangGerak) { el.innerText = akhir; return; }
  const t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / 700); el.innerText = Math.round(n * p); if (p < 1) requestAnimationFrame(f); })(t0);
}

// ===================== Wallet =====================
async function dapatkanKontrakTulis() { const signer = await provider.getSigner(); return kontrak.connect(signer); }

async function hubungkanWallet() {
  if (!provider) { $("address").innerText = "MetaMask tidak ditemukan."; sedih("Grrr… pasang MetaMask dulu."); return; }
  try {
    const akun = await provider.send("eth_requestAccounts", []);
    akunAktif = akun[0];
    $("address").innerText = akunAktif;
    $("saldo").innerText = ethers.formatEther(await provider.getBalance(akunAktif)) + " ETH";
    await muatPeran();
    bicara("Awas, ada tamu! Selamat datang, " + sh(akunAktif), "melolong");
    await segarkan();
  } catch (e) { $("address").innerText = "Gagal connect — cek MetaMask."; console.error(e); sedih(); }
}
$("btnConnect").onclick = hubungkanWallet;
if (window.ethereum && window.ethereum.on) {
  window.ethereum.on("accountsChanged", () => location.reload());
  window.ethereum.on("chainChanged", () => location.reload());
}

async function muatPeran() {
  const own = await kontrak.owner();
  adalahOwner = own.toLowerCase() === akunAktif.toLowerCase();
  const st = await kontrak.staffs(akunAktif);
  peranStaf = st.active ? Number(st.role) : 0;
  const el = $("peran");
  el.innerText = adalahOwner ? "Owner" : peranStaf ? PERAN[peranStaf] : "Bukan staf";
  el.className = "lencana " + (adalahOwner ? "owner" : peranStaf ? "kasir" : "");
}

// ===================== Baca: ringkasan, katalog =====================
async function muatRingkasan() {
  const [len, v, pc, ac] = await Promise.all([kontrak.getChainLength(), kontrak.verifyChain(), kontrak.productCount(), kontrak.accessoryCount()]);
  animasiAngka($("statBlok"), len.toString());
  $("statValid").innerText = v[0] ? "Utuh ✓" : "Rusak: blok " + v[1];
  $("statValid").style.color = v[0] ? "var(--ok)" : "var(--bad)";
  animasiAngka($("statProduk"), pc.toString());
  animasiAngka($("statAksesori"), ac.toString());
}
$("btnRefresh").onclick = () => segarkan().then(() => bicara("Data disegarkan dari rantai."));

async function ambilProduk() {
  const n = Number(await kontrak.productCount());
  return Promise.all(Array.from({ length: n }, (_, i) => kontrak.products(i + 1).then((p) => ({ id: i + 1, kat: Number(p.category), nama: p.name, harga: p.price, stok: p.stock, aktif: p.active }))));
}
async function ambilAksesori() {
  const n = Number(await kontrak.accessoryCount());
  return Promise.all(Array.from({ length: n }, (_, i) => kontrak.accessories(i + 1).then((a) => ({ id: i + 1, nama: a.name, harga: a.price, aktif: a.active }))));
}

async function muatKatalog() {
  const [ps, as] = await Promise.all([ambilProduk(), ambilAksesori()]);
  $("daftarProduk").innerHTML = ps.length ? `<table><thead><tr><th>ID</th><th>Kategori</th><th>Nama</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>` +
    ps.map((p) => `<tr><td>${p.id}</td><td>${KATEGORI[p.kat]}</td><td>${esc(p.nama)}</td><td>${rp(p.harga)}</td><td>${p.stok}</td>` +
      `<td><span class="badge badge-${p.aktif ? "aktif" : "nonaktif"}">${p.aktif ? "Aktif" : "Nonaktif"}</span></td>` +
      `<td><button class="kecil" data-aksi="stok" data-id="${p.id}">+ Stok</button>` +
      `<button class="kecil sekunder" data-aksi="harga" data-id="${p.id}">Harga</button>` +
      `<button class="kecil sekunder" data-aksi="aktif" data-id="${p.id}" data-v="${p.aktif ? 0 : 1}">${p.aktif ? "Nonaktifkan" : "Aktifkan"}</button></td></tr>`).join("") + "</tbody></table>"
    : "Belum ada produk. Owner bisa menambah di seksi Admin.";
  $("daftarAksesori").innerHTML = as.length ? `<table><thead><tr><th>ID</th><th>Nama</th><th>Harga</th><th>Status</th></tr></thead><tbody>` +
    as.map((a) => `<tr><td>${a.id}</td><td>${esc(a.nama)}</td><td>${rp(a.harga)}</td><td>${a.aktif ? "Aktif" : "Nonaktif"}</td></tr>`).join("") + "</tbody></table>" : "Belum ada aksesori.";
}

$("daftarProduk").onclick = (e) => {
  const b = e.target.closest("button[data-aksi]"); if (!b) return;
  const id = b.dataset.id, el = $("elKatalog");
  if (b.dataset.aksi === "stok") {
    const n = prompt("Jumlah stok yang ditambahkan untuk produk #" + id + ":");
    if (n && Number(n) > 0) kirimTx(el, "Tambah stok", (k) => k.restock(id, n));
  } else if (b.dataset.aksi === "harga") {
    const n = prompt("Harga baru produk #" + id + " (Rupiah, angka saja):");
    if (n && Number(n) > 0) kirimTx(el, "Ubah harga", (k) => k.setProductPrice(id, n));
  } else kirimTx(el, "Ubah status produk", (k) => k.setProductActive(id, b.dataset.v === "1"));
};

// ===================== Tulis: helper transaksi =====================
// Alur UI: signing -> pending -> confirmed / gagal. Serigala melolong saat sukses, sedih saat gagal.
async function kirimTx(el, label, buat) {
  if (!provider) { setStatusTx(el, "gagal", "MetaMask tidak ditemukan."); return false; }
  try {
    const k = await dapatkanKontrakTulis();
    setStatusTx(el, "signing", "Menunggu tanda tangan di MetaMask...");
    const tx = await buat(k);
    setStatusTx(el, "pending", "Transaksi dikirim, menunggu konfirmasi...");
    const r = await tx.wait();
    if (r.status === 1) {
      setStatusTx(el, "confirmed", label + " berhasil! Hash: " + tx.hash);
      lolong();
      await segarkan();
      return true;
    }
    setStatusTx(el, "gagal", "Gagal (revert) — cek aturan di contract."); sedih();
  } catch (e) { setStatusTx(el, "gagal", pesanError(e)); sedih(); console.error(e); }
  return false;
}

async function segarkan() {
  try { await Promise.all([muatRingkasan(), muatKatalog(), isiPilihanProduk(), muatLedger()]); }
  catch (e) { $("elKatalog").innerText = "Gagal membaca: cek alamat contract dan jaringan."; console.error(e); }
}

// ===================== Penjualan =====================
const pilihanAksesori = () => [...document.querySelectorAll("#listAksesori input:checked")].map((i) => BigInt(i.value));

async function isiPilihanProduk() {
  const [ps, as] = await Promise.all([ambilProduk(), ambilAksesori()]);
  const dipilih = $("pilihProduk").value;
  $("pilihProduk").innerHTML = ps.filter((p) => p.aktif && p.stok > 0n)
    .map((p) => `<option value="${p.id}">#${p.id} ${esc(p.nama)} · ${rp(p.harga)} · stok ${p.stok}</option>`).join("");
  if (dipilih) $("pilihProduk").value = dipilih;
  $("listAksesori").innerHTML = as.filter((a) => a.aktif)
    .map((a) => `<label><input type="checkbox" value="${a.id}">${esc(a.nama)} (${rp(a.harga)})</label>`).join("") || "<small>Tidak ada aksesori aktif.</small>";
  await hitungTotal();
}

async function hitungTotal() {
  const el = $("totalPreview");
  try {
    if (!$("pilihProduk").value) { el.innerText = "-"; return; }
    const t = await kontrak.previewTotal($("pilihProduk").value, $("jualQty").value || 0, pilihanAksesori());
    el.innerText = rp(t); el.classList.remove("naik"); void el.offsetWidth; el.classList.add("naik");
  } catch (e) { el.innerText = "-"; }
}
$("pilihProduk").onchange = hitungTotal;
$("jualQty").oninput = hitungTotal;
$("listAksesori").onchange = hitungTotal;

$("btnJual").onclick = () => {
  const buyer = $("jualPembeli").value.trim(), location = $("jualLokasi").value.trim();
  if (!buyer || !location || !$("pilihProduk").value || Number($("jualQty").value) <= 0) {
    setStatusTx($("elJual"), "gagal", "Isi pembeli, lokasi, produk, dan jumlah lebih dari 0 dulu."); sedih(); return;
  }
  kirimTx($("elJual"), "Penjualan", (k) => k.recordSale({ buyer, productId: $("pilihProduk").value, quantity: $("jualQty").value, accessoryIds: pilihanAksesori(), location }));
};

// ===================== Buku besar =====================
function formatWaktu(detik) {
  const f = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const b = {}; for (const p of f.formatToParts(new Date(Number(detik) * 1000))) if (p.type !== "literal") b[p.type] = p.value;
  return `${b.day} ${b.month} ${b.year}, ${b.hour}:${b.minute} WIB`;
}

async function muatLedger() {
  const len = Number(await kontrak.getChainLength());
  const [v, salinan] = await Promise.all([kontrak.verifyChain(), Promise.all(Array.from({ length: len }, (_, i) => kontrak.getBlock(i + 1).then(async (b) => ({ b, st: i === 0 ? 0 : Number(await kontrak.statusTransaksi(i + 1)) }))))]);
  setStatusTx($("infoRantai"), v[0] ? "confirmed" : "gagal", v[0] ? `Rantai utuh: ${len} blok, semua hash cocok.` : `Rantai rusak mulai blok #${v[1]}.`);
  const terbaru = [...salinan].reverse(); // blok terbaru di atas
  $("elLedger").innerHTML = terbaru.map(({ b, st }, n) => {
    const s = b.sale, i = Number(b.index), gen = i === 1, ref = !gen && Number(s.status) === 1;
    const kelas = !v[0] && i >= Number(v[1]) ? "rusak" : gen ? "gen" : ref ? "ref" : "";
    const lencana = gen ? '<span class="badge badge-genesis">Genesis</span>' : ref ? `<span class="badge badge-refund">Refund atas #${s.refBlock}</span>` : st === 1 ? '<span class="badge badge-direfund">Sudah direfund</span>' : '<span class="badge badge-berhasil">Berhasil</span>';
    const tombol = !gen && !ref && st === 0 ? `<button class="kecil bahaya" data-refund="${i}">Refund</button>` : "";
    return `<div class="blok ${kelas}" style="animation-delay:${n * 60}ms"><div class="atas"><div><b>Blok #${i}</b> <small>${formatWaktu(b.timestamp)}</small></div><div>${lencana} ${tombol}</div></div>` +
      (gen ? "" : `<div class="kv"><div><span>Pembeli</span><br>${esc(s.buyer)}</div><div><span>Produk</span><br>${esc(s.productName)} × ${s.quantity}</div><div><span>Aksesori</span><br>${esc(s.accessories)}</div>` +
        `<div><span>Satuan + aksesori</span><br>${rp(s.unitPrice)} + ${rp(s.accessoryPrice)}</div><div><span>Total</span><br><b>${rp(s.total)}</b></div><div><span>Stok</span><br>${s.stockBefore} → ${s.stockAfter}</div>` +
        `<div><span>Penjual</span><br>${esc(s.seller)}</div><div><span>Lokasi</span><br>${esc(s.location)}</div></div>`) +
      `<div class="hash">hash ${b.hash}<br>prev&nbsp; ${gen ? "(genesis)" : b.prevHash}</div></div>`;
  }).join("");
  isiPilihanDokumen(terbaru); // [P14] dropdown dokumen ikut diisi dari rantai
}

$("btnVerifikasi").onclick = async () => {
  try { const v = await kontrak.verifyChain(); await muatLedger(); v[0] ? lolong("Awooo! Rantai utuh, tidak ada yang berani mengubah.") : sedih("Grrr! Rantai rusak di blok #" + v[1]); }
  catch (e) { sedih(); console.error(e); }
};
$("elLedger").onclick = (e) => {
  const b = e.target.closest("button[data-refund]"); if (!b) return;
  if (confirm("Refund transaksi #" + b.dataset.refund + "? Stok akan dikembalikan.")) kirimTx($("elRefund"), "Refund", (k) => k.refundSale(b.dataset.refund));
};

// ===================== Admin =====================
$("btnTambahProduk").onclick = () => {
  const nama = $("admNama").value.trim();
  if (!nama || Number($("admHarga").value) <= 0) { setStatusTx($("elProduk"), "gagal", "Isi nama dan harga lebih dari 0 dulu."); sedih(); return; }
  kirimTx($("elProduk"), "Tambah produk", (k) => k.addProduct($("admKat").value, nama, $("admHarga").value, $("admStok").value || 0));
};
$("btnTambahAks").onclick = () => {
  const nama = $("admAksNama").value.trim();
  if (!nama || Number($("admAksHarga").value) <= 0) { setStatusTx($("elAks"), "gagal", "Isi nama dan harga lebih dari 0 dulu."); sedih(); return; }
  kirimTx($("elAks"), "Tambah aksesori", (k) => k.addAccessory(nama, $("admAksHarga").value));
};
$("btnSeed").onclick = () => kirimTx($("elAks"), "Muat katalog contoh", (k) => k.seedSampleCatalog());
$("btnStaff").onclick = () => {
  const a = $("staffAlamat").value.trim(), n = $("staffNama").value.trim();
  if (!ethers.isAddress(a) || !n) { setStatusTx($("elStaff"), "gagal", "Alamat wallet dan nama staf harus valid."); sedih(); return; }
  kirimTx($("elStaff"), "Simpan staf", (k) => k.setStaff(a, n, Number($("staffPeran").value), $("staffAktif").value === "1"));
};
$("btnOwner").onclick = () => {
  const a = $("ownerBaru").value.trim();
  if (!ethers.isAddress(a)) { setStatusTx($("elOwner"), "gagal", "Alamat owner baru tidak valid."); sedih(); return; }
  if (confirm("Pindahkan kepemilikan ke " + a + "?")) kirimTx($("elOwner"), "Pindah kepemilikan", (k) => k.transferOwnership(a));
};

// ===================== Dokumen IPFS (Pertemuan 14) =====================

// ---------- Tampilkan dokumen (Tahap 4) ----------
// Baca CID dari contract (dokumenTransaksi) dan render sebagai link gateway —
// bukan teks mentah, dan bukan hardcode. CID kosong ("") berarti transaksi ini belum punya dokumen.
async function muatDokumen(idBlok) {
  if (!elDokumen) { console.error("Elemen #dokumen tidak ada di index.html"); return; }
  if (!idBlok) { elDokumen.innerHTML = "<p>Belum ada transaksi penjualan untuk diberi dokumen.</p>"; return; }
  try {
    const cid = await kontrak.dokumenTransaksi(BigInt(idBlok));
    if (!cid) { elDokumen.innerHTML = "<p>Belum ada dokumen untuk transaksi ini.</p>"; return; }
    const c = esc(cid); // di-escape dulu sebelum masuk innerHTML
    elDokumen.innerHTML =
      `<a ${GAYA_LINK} href="${GATEWAY}${c}" target="_blank" rel="noopener">Buka Dokumen (IPFS)</a> · ` +
      `<a ${GAYA_LINK} href="${GATEWAY_2}${c}" target="_blank" rel="noopener">via ipfs.io</a>` +
      `<p class="mono">CID: ${c}</p>`;
  } catch (e) {
    elDokumen.innerText = "Gagal membaca CID: cek alamat contract dan jaringan.";
    console.error(e);
  }
}

// Dropdown diisi dari rantai (bukan diketik angka): hanya blok penjualan — bukan genesis, bukan blok refund.
function isiPilihanDokumen(salinan) {
  const sel = $("pilihDokumenBlok"), dipilih = sel.value;
  sel.innerHTML = salinan.filter(({ b }) => Number(b.index) > 1 && Number(b.sale.status) === 0)
    .map(({ b }) => `<option value="${b.index}">Blok #${b.index} · ${esc(b.sale.buyer)} · ${esc(b.sale.productName)}</option>`).join("");
  if (dipilih) sel.value = dipilih;
  muatDokumen(sel.value);
}

// ---------- Simpan CID on-chain (Tahap 3) ----------
// Form #formDokumen memakai event submit (bukan onclick tombol) — preventDefault() wajib,
// kalau tidak halaman reload dan transaksi batal. Tulis HARUS lewat signer (dapatkanKontrakTulis):
// kontrak di atas memakai provider (baca saja), jadi kontrak.simpanDokumen langsung akan gagal
// dengan "contract runner does not support sending transactions".
async function kirimDokumen(event) {
  event.preventDefault();
  const id = $("pilihDokumenBlok").value;
  const cid = $("inputCid").value.trim();
  if (!provider) { setStatusTx(elSimpanDokumen, "gagal", "MetaMask tidak ditemukan."); return; }
  if (!id || !cid) { setStatusTx(elSimpanDokumen, "gagal", "Pilih transaksi dan isi CID dulu."); sedih(); return; }
  const btn = $("btnSimpanDokumen");
  btn.disabled = true;
  try {
    const kontrakTulis = await dapatkanKontrakTulis();
    setStatusTx(elSimpanDokumen, "signing", "Menunggu tanda tangan di MetaMask...");
    const tx = await kontrakTulis.simpanDokumen(BigInt(id), cid);
    setStatusTx(elSimpanDokumen, "pending", "Transaksi dikirim, menunggu konfirmasi...");
    const receipt = await tx.wait();
    if (receipt.status === 1) {
      setStatusTx(elSimpanDokumen, "confirmed", "Berhasil! CID tersimpan on-chain. Hash: " + tx.hash);
      lolong("Awooo! Dokumen tertaut ke transaksi #" + id);
      $("inputCid").value = "";
      await segarkan();
      await muatDokumen(id); // kartu dokumen langsung menampilkan link baru
    } else {
      setStatusTx(elSimpanDokumen, "gagal", "Gagal (revert) — cek aturan di contract."); sedih();
    }
  } catch (e) {
    const t = [e.reason, e.shortMessage, e.message, e.info && e.info.error && e.info.error.message].filter(Boolean).join(" ");
    if (e.code === 4001 || e.code === "ACTION_REJECTED") {
      setStatusTx(elSimpanDokumen, "gagal", "Transaksi dibatalkan pengguna.");
    } else if (t.includes("Hanya pencatat atau owner")) {
      setStatusTx(elSimpanDokumen, "gagal", "Ditolak: hanya staf yang mencatat transaksi ini (atau owner) yang boleh menyimpan CID-nya. Ganti akun MetaMask.");
    } else if (t.includes("Bukan staff aktif")) {
      setStatusTx(elSimpanDokumen, "gagal", "Ditolak: akun ini bukan staf aktif. Owner perlu mendaftarkannya di bagian Admin.");
    } else if (t.includes("Transaksi tidak ditemukan")) {
      setStatusTx(elSimpanDokumen, "gagal", "Transaksi belum ada — catat penjualan dulu (ingat: setelah deploy ulang rantai mulai dari awal).");
    } else if (t.includes("Bukan transaksi penjualan")) {
      setStatusTx(elSimpanDokumen, "gagal", "Dokumen hanya bisa ditautkan ke blok penjualan, bukan genesis atau blok refund.");
    } else if (t.includes("CID tidak boleh kosong")) {
      setStatusTx(elSimpanDokumen, "gagal", "CID tidak boleh kosong.");
    } else {
      setStatusTx(elSimpanDokumen, "gagal", "Gagal mengirim: cek jaringan dan saldo.");
      console.error(e);
    }
    sedih();
  } finally {
    btn.disabled = false;
  }
}
$("formDokumen").addEventListener("submit", kirimDokumen);
$("btnMuatDokumen").onclick = () => muatDokumen($("pilihDokumenBlok").value);
$("pilihDokumenBlok").addEventListener("change", (e) => muatDokumen(e.target.value));

// ===================== Event Listening & Feed =====================
const JENIS_FEED = ["SaleRecorded", "SaleRefunded", "Restocked", "PriceChanged", "DokumenDitautkan"];
const cacheWaktu = new Map();
async function waktuBlok(n) {
  if (cacheWaktu.has(n)) return cacheWaktu.get(n);
  try { const t = formatWaktu((await provider.getBlock(n)).timestamp); cacheWaktu.set(n, t); return t; } catch (e) { return "-"; }
}

// Info transaksi (pembeli · produk × jumlah) untuk item feed dokumen — di-cache per blok.
const cacheTransaksi = new Map();
async function infoTransaksi(idx) {
  const k = String(idx);
  if (cacheTransaksi.has(k)) return cacheTransaksi.get(k);
  try {
    const b = await kontrak.getBlock(idx);
    const t = `${b.sale.buyer} · ${b.sale.productName} × ${b.sale.quantity}`;
    cacheTransaksi.set(k, t); return t;
  } catch (e) { return "-"; }
}

async function buatItemFeed(log) {
  const a = log.args, nama = log.eventName || (log.fragment && log.fragment.name);
  const waktu = await waktuBlok(log.blockNumber);

  // [P14] Item dokumen: LIMA baris — judul (tanpa badge), transaksi, tanggal/blok/hash, pelaku/event, CID + link.
  if (nama === "DokumenDitautkan") {
    const info = await infoTransaksi(a.blockIndex);
    const c = esc(a.cid);
    return `<div class="item"><div class="feed-judul">Transaksi #${a.blockIndex} — Dokumen Ditautkan</div>` +
      `<div class="feed-meta">${esc(info)}</div>` +
      `<div class="feed-meta">${waktu} · Blok ${log.blockNumber} · tx ${sh(log.transactionHash)}</div>` +
      `<div class="feed-meta">Pelaku: ${sh(a.pelaku)} · Event: DokumenDitautkan</div>` +
      `<div class="feed-meta">CID: ${esc(sh(a.cid))} · <a ${GAYA_LINK} href="${GATEWAY}${c}" target="_blank" rel="noopener">Buka Dokumen (IPFS)</a></div></div>`;
  }

  let judul, meta;
  if (nama === "SaleRecorded") { judul = `Penjualan #${a.transactionId}`; meta = `Produk #${a.productId} × ${a.quantity} · Total ${rp(a.total)}`; }
  else if (nama === "SaleRefunded") { judul = `Refund blok #${a.originalBlock}`; meta = `Blok refund #${a.refundBlock} · Oleh ${sh(a.by)}`; }
  else if (nama === "Restocked") { judul = `Restock produk #${a.productId}`; meta = `+${a.amount} unit · Stok baru ${a.newStock}`; }
  else { judul = `Harga produk #${a.productId} berubah`; meta = `${rp(a.oldPrice)} → ${rp(a.newPrice)} · Oleh ${sh(a.by)}`; }
  return `<div class="item"><div class="feed-judul">${judul}<span class="badge badge-aktif">${nama}</span></div>` +
    `<div class="feed-meta">${meta}</div><div class="feed-meta">${waktu} · Blok ${log.blockNumber} · tx ${sh(log.transactionHash)}</div></div>`;
}

// Kunci unik tiap log — mencegah item ganda bila event yang sama datang dari histori DAN dari listener.
const sudahTampil = new Set();
const kunciLog = (log) => log.transactionHash + ":" + log.index;

async function tambahKeFeed(log) { // event live: di ATAS, disorot sebentar
  const kunci = kunciLog(log);
  if (sudahTampil.has(kunci)) return;
  sudahTampil.add(kunci);
  const html = await buatItemFeed(log);
  const ph = $("elFeed").querySelector(":scope > small"); if (ph) ph.remove(); // hapus "Belum ada event."
  $("elFeed").insertAdjacentHTML("afterbegin", html.replace('class="item"', 'class="item baru"'));
  lolong("Awooo! Ada event baru: " + (log.eventName || ""));
}

// Histori via queryFilter, urut terbaru di atas (blockNumber, lalu index). Listener dipasang SETELAH histori agar tidak duplikat.
async function muatFeed(jenis) {
  try {
    const daftar = jenis ? [jenis] : JENIS_FEED;
    const semua = (await Promise.all(daftar.map((n) => kontrak.queryFilter(n, BLOK_AWAL_FEED, "latest")))).flat()
      .sort((x, y) => y.blockNumber - x.blockNumber || y.index - x.index);
    sudahTampil.clear();
    semua.forEach((log) => sudahTampil.add(kunciLog(log)));
    $("elFeed").innerHTML = semua.length ? "" : "<small>Belum ada event.</small>";
    for (const log of semua) $("elFeed").insertAdjacentHTML("beforeend", await buatItemFeed(log));
    pasangListener();
  } catch (e) { $("elFeed").innerText = "Gagal memuat feed: cek alamat contract dan ABI."; console.error(e); }
}
$("btnFilterFeed").onclick = () => muatFeed($("pilihFeed").value);

// Handler bernama supaya bisa dilepas dengan off(). Argumen terakhir = payload; log ada di payload.log.
const handlerEvent = {};
let listenerAktif = false;
function pasangListener() {
  if (listenerAktif) return;
  JENIS_FEED.forEach((n) => {
    handlerEvent[n] = (...args) => { const p = args[args.length - 1]; const f = $("pilihFeed").value; if (!f || f === n) tambahKeFeed(p.log); segarkan(); };
    kontrak.on(n, handlerEvent[n]);
  });
  listenerAktif = true;
}
function lepasListener() { JENIS_FEED.forEach((n) => handlerEvent[n] && kontrak.off(n, handlerEvent[n])); listenerAktif = false; }
window.addEventListener("beforeunload", lepasListener);

// ===================== Mulai =====================
(async function mulai() {
  if (!kontrak) { bicara("Grrr… MetaMask atau alamat kontrak belum siap.", "sedih"); return; }
  try {
    const net = await provider.getNetwork();
    if (net.chainId !== ID_JARINGAN) bicara("Pindah ke jaringan " + NAMA_JARINGAN + " dulu.", "sedih");
    await segarkan();
    await muatFeed("");
  } catch (e) { $("elKatalog").innerText = "Gagal membaca: cek alamat contract dan ABI."; console.error(e); }
})();
