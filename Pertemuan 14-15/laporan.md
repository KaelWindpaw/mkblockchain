# Laporan Praktikum 14–15: IPFS & Deployment Sepolia

**Proyek:** dApp ComLedger — Buku Besar Penjualan Toko Komputer
**Mata kuliah:** Teknologi & Rekayasa Blockchain — UIN Siber Syekh Nurjati Cirebon
**Kelompok / Anggota:** **Abie Prayoga Alfarisi, Marsel, Nazwa Nabilla**
**Tanggal:** 12 Desember 2026

---

## 1. Ringkasan

Kontrak `ComLedger.sol` (asli + tambahan P14: `dokumenTransaksi`, `simpanDokumen`, event `DokumenDitautkan`) berhasil di-deploy ke **Ethereum Sepolia Testnet (chain ID 11155111)** dan diverifikasi di tiga explorer (Etherscan, Sourcify, Blockscout). Dokumen nota transaksi diunggah ke IPFS (Pinata), lalu **hanya CID-nya** disimpan on-chain lewat `simpanDokumen`. Frontend dipublikasikan di Netlify.

## 2. Data Deployment (Sepolia)

| Item | Nilai |
|---|---|
| Jaringan | Ethereum Sepolia Testnet (11155111) |
| Alamat kontrak | `0x5e780876daB912712A01026D76ECB508021f26dC` |
| Alamat deployer / owner | `0x72b21f4F1168c2bed8585595cebD9080657134C8` |
| Hash transaksi deploy | `0xb8aef2…912071` → **0xb16f5d321ce877874e5a89334efa78f9cab772b680bc4f8f07106fee166e9af2** |
| Blok deploy | `12,321,535` (tx #98) |
| Compiler | solc 0.8.34 (+commit.80d5c536) |
| Optimizer | On, 200 runs |
| EVM version | osaka |
| Ukuran kode | Runtime 16.286 bytes · Creation 18.185 bytes |
| Jumlah baris `ComLedger.sol` | 360 |
| Link Etherscan | https://sepolia.etherscan.io/address/0x5e780876daB912712A01026D76ECB508021f26dC |
| Link frontend (Netlify) | **https://guileless-daffodil-ca6d11.netlify.app/** |
| Repo GitHub | **https://github.com/KaelWindpaw/mkblockchain.git** |

Alamat akun uji:

| Peran | Alamat |
|---|---|
| Owner (deployer) | `0x72b21f4F1168c2bed8585595cebD9080657134C8` |
| Staf/kasir "Abie Prayoga" | **0x4CcA0bfF8b838BCaABfc6955C60Bd15b8ebc64e6** |

## 3. Verifikasi Kontrak

### 3.1 Etherscan — Source Code Verified (Exact Match)

Kode terverifikasi dengan status **Exact Match**, nama kontrak `ComLedger`, compiler v0.8.34, optimizer 200 runs.

![Etherscan: source code verified](images/etherscan_verfi_done.png)

### 3.2 Sourcify — Exact Match (runtime & creation bytecode)

Sourcify mengonfirmasi runtime bytecode dan creation bytecode cocok byte demi byte. Terlihat juga data deployment: deployer `0x72b21f…7134C8`, blok `12,321,535`.

![Sourcify: exact match](images/sourcify_verif_done.png)

### 3.3 Blockscout — Verified (Bytecode Database)

![Blockscout: contract verified](images/Spolia_verif_done.png)

## 4. Read Contract di Etherscan

Antarmuka *Read Contract* menampilkan seluruh fungsi baca kontrak, termasuk fungsi tambahan P14 **`dokumenTransaksi`** (nomor 4), selain `getBlock`, `getChainLength`, `verifyChain`, `owner`, `products`, dan lainnya.

![Read Contract: daftar fungsi (bagian atas)](images/etherscanlagi.png)

![Read Contract: fungsi 1–13](images/readContract.png)

![Read Contract: fungsi 6–19 (termasuk verifyChain)](images/readpt2.png)

**Bukti pembacaan CID on-chain:** panggil `dokumenTransaksi(2)` di Read Contract, lalu bandingkan hasilnya dengan CID pada Bagian 5.
**[ISI: tangkapan layar hasil `dokumenTransaksi(2)` → `![dokumenTransaksi(2)](images/nama_file.png)`]**

## 5. Dokumen IPFS dan Catatan CID

Dokumen yang dipakai adalah **nota penjualan (PDF)** untuk tiap transaksi, dibuat dari data blok di Buku Besar, lalu diunggah ke Pinata (jaringan **Public**). Yang tersimpan on-chain hanya CID, bukan file-nya.

Data transaksi di kontrak Sepolia:

| Blok | Waktu (WIB) | Pembeli | Produk | Jml | Total (Rp) | Dicatat oleh | Lokasi |
|---|---|---|---|---|---|---|---|
| #2 | 12 Des 2026, 17:14 | Abie | ASUS ROG X870E | 1 | 12.546.000 | Abie Prayoga | Kuningan |
| #3 | 12 Des 2026, 22:40 | Legoshi | GeForce RTX 5080 AORUS MASTER ICE 16G GDDR7 | 1 | 31.599.000 | Abie Prayoga | Cirebon |
| #4 | 12 Des 2026, 22:43 | Farrel | AMD RYZEN 7 9800X3D | 5 | 44.750.000 | Abie Prayoga | Palembang |
| #5 | 12 Des 2026, 22:44 | Nur Aini | ASUS ROG X870E | 1 | 12.546.000 | Owner | Cirebon |

Catatan CID per transaksi:

| Blok | File nota | CID (IPFS) | Link gateway | Hash tx `simpanDokumen` | Akun penyimpan |
|---|---|---|---|---|---|
| #2 | `nota-sepolia-blok-2.pdf` | **[ISI: CID]** | `https://ipfs.io/ipfs/<CID>` | **[ISI: 0x...]** | **[ISI]** |
| #3 | `nota-sepolia-blok-3.pdf` | **[ISI: CID]** | `https://ipfs.io/ipfs/<CID>` | **[ISI: 0x...]** | **[ISI]** |
| #4 | `nota-sepolia-blok-4.pdf` | **[ISI: CID]** | `https://ipfs.io/ipfs/<CID>` | **[ISI: 0x...]** | **[ISI]** |
| #5 | `nota-sepolia-blok-5.pdf` | **[ISI: CID]** | `https://ipfs.io/ipfs/<CID>` | **[ISI: 0x...]** | **[ISI]** |

Aturan akses `simpanDokumen` (dari kontrak): pemanggil harus **staf aktif**, dan harus **pencatat transaksi itu atau owner**. Blok genesis dan blok refund ditolak.

## 6. Pengujian

### 6.1 Alur normal
1. Owner memuat katalog contoh dan mendaftarkan staf.
2. Staf mencatat penjualan (Blok #2 sampai #5).
3. Nota diunggah ke Pinata, lalu CID disimpan lewat form **Dokumen** di frontend.
4. Link dokumen dibuka lewat gateway; Live Feed menampilkan event `DokumenDitautkan`.
5. **Verifikasi Rantai** menyatakan rantai utuh (penautan CID tidak mengubah hash blok karena `dokumenTransaksi` berada di luar data yang di-hash).

**[ISI: tangkapan layar kartu Dokumen, Live Feed, dan hasil Verifikasi Rantai]**

### 6.2 Uji penolakan (revert)

| Skenario | Pesan yang muncul |
|---|---|
| Akun bukan pencatat dan bukan owner | "Hanya pencatat atau owner" — **[ISI: tangkapan layar]** |
| Akun bukan staf aktif | "Bukan staff aktif" — **[ISI: tangkapan layar]** |

### 6.3 Integritas dokumen (content addressing)
- CID di URL, di dashboard, dan di kontrak sama: **[ISI: ya/tidak + bukti]**
- Salinan nota yang diubah 1 byte menghasilkan CID berbeda: **[ISI: CID asli vs CID revisi]**

## 7. Keamanan

- `.env` dan private key tidak ada di repo (`.gitignore` memuat `.env`).
- Akun deploy adalah akun baru khusus praktikum (bukan akun Hardhat lokal, bukan akun berisi aset asli).
- Hanya tiga file diunggah ke Netlify: `index.html`, `app.js`, `global.css`.
- Dokumen yang diunggah ke IPFS hanya berisi data fiktif (IPFS bersifat publik).

## 8. Struktur Repositori

```
/
├── contracts/ComLedger.sol
├── scripts/deploy.js
├── hardhat.config.ts
├── index.html
├── app.js
├── global.css
├── laporan.md
└── images/
    ├── etherscan_verfi_done.png
    ├── etherscanlagi.png
    ├── readContract.png
    ├── readpt2.png
    ├── sourcify_verif_done.png
    └── Spolia_verif_done.png
```
