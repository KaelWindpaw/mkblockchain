# Laporan Audit - ComLedger

Objek audit: `ComLedger.sol` (Solidity ^0.8.20), buku besar penjualan toko komputer berbasis rantai blok berhash.
Aktor: **owner** (Admin), **staff aktif** (Cashier/Admin hasil `setStaff`), **bukan-staff**.

## Inventaris fungsi tulis

| Fungsi | Boleh dipanggil | Pengaman | Hasil uji |
|---|---|---|---|
| setStaff | owner | modifier onlyOwner + akun != 0/owner, nama tidak kosong, role != None | revert "Hanya owner" untuk kasir |
| transferOwnership | owner | onlyOwner + newOwner != 0/owner | revert untuk bukan-owner; **Temuan T2** |
| addProduct | owner | onlyOwner + nama tidak kosong, harga > 0 | revert untuk kasir |
| addAccessory | owner | onlyOwner + nama tidak kosong, harga > 0 | revert untuk kasir |
| setProductPrice | owner | onlyOwner + id valid, harga > 0 | revert untuk kasir; snapshot harga transaksi lama tetap |
| setProductActive | owner | onlyOwner + id valid | revert untuk kasir |
| seedSampleCatalog | owner | onlyOwner + flag sampleSeeded (sekali pakai) | revert untuk kasir |
| restock | staff aktif (semua role) | onlyStaff + id valid, amount > 0 | revert untuk bukan-staff; **Temuan T1** |
| recordSale | staff aktif (semua role) | onlyStaff + validasi buyer, lokasi, produk, qty, stok, produk aktif | revert untuk bukan-staff / staff nonaktif / input tidak valid |
| refundSale | owner | onlyOwner + status Berhasil (anti refund-ganda) | revert untuk kasir, refund ganda, blok refund, genesis |

Fungsi baca (`verifyChain`, `getBlock`, `getStock`, `previewTotal`, `getStatusTransaksi`, `isRefunded`, dst.) bersifat `view` dan tidak mengubah state.

## Temuan

### T1 - restock bisa dilakukan semua staff tanpa batas (Sedang)
Bukti: test "TEMUAN T1: kasir (Cashier) bisa restock..." hijau -
  kasir ber-role Cashier memanggil `restock(1, 1000000)` dan stok produk 1 menjadi 1.000.010.
  `restock` hanya dijaga `onlyStaff` (baris 160); role tidak diperiksa dan tidak ada batas jumlah,
  sehingga stok (dan `stockBefore`/`stockAfter` pada blok penjualan) dapat dimanipulasi oleh kasir.
Rekomendasi: batasi ke Admin/owner, mis. modifier `onlyAdmin`
  `require(staffs[msg.sender].active && staffs[msg.sender].role == Role.Admin, "Hanya admin");`
  atau ganti `onlyStaff` menjadi `onlyOwner` pada `restock`; opsional tambahkan batas maksimum per transaksi.
Status: Diperbaiki / Ditunda (alasan)

### T2 - transferOwnership tidak mencabut hak owner lama (Sedang)
Bukti: test "TEMUAN T2: setelah transferOwnership, pemilik lama masih staff Admin aktif" hijau -
  setelah `transferOwnership(pemilikBaru)`, `staffs(pemilikLama)` masih `active = true` dan `role = Admin`;
  pemilik lama tetap bisa `restock` dan `recordSale`. Tidak ada fungsi `onlyOwner` yang menjadi bisa
  diakses, tetapi akses tulis ke buku besar tetap ada.
  Test "TEMUAN T2b" menunjukkan transfer berlaku seketika ke alamat mana pun (salah ketik alamat
  = kepemilikan hilang permanen, tanpa konfirmasi penerima).
Rekomendasi: di `transferOwnership` tambahkan `staffs[prev].active = false;`
  (atau turunkan menjadi Cashier), dan pertimbangkan pola dua langkah
  (`proposeOwner` lalu `acceptOwnership` oleh penerima).
Status: Diperbaiki / Ditunda (alasan)

### T3 - Reentrancy: tidak berlaku (Info, bukan temuan)
Bukti: pencarian `.transfer(` / `.call(` / `.send(` / `payable` / `delegatecall` / `selfdestruct` /
  `receive(` / `fallback` di `ComLedger.sol` = 0 baris (grep 'transfer' saja mengenai 1 baris -
  definisi fungsi `transferOwnership` di baris 108, bukan pemanggilan luar; grep -i menambah 2 baris
  `OwnershipTransferred`, yaitu deklarasi event baris 71 dan `emit` baris 113); contract tidak menyimpan ether.
  `refundSale` memang mengubah status sebelum menulis blok (pola checks-effects-interactions),
  tetapi tidak ada interaksi eksternal sehingga tidak ada celah reentrancy.
Rekomendasi: tidak perlu ReentrancyGuard selama tidak ada fungsi
  yang memanggil pihak luar; pasang guard bila nanti ada
  fungsi refund/tarik dana dalam ether atau token.
Status: Tidak perlu diperbaiki

## Kontrol yang terbukti berfungsi (tanpa temuan)
- Semua fungsi admin (`setStaff`, `addProduct`, `addAccessory`, `setProductPrice`, `setProductActive`,
  `seedSampleCatalog`, `refundSale`, `transferOwnership`) menolak non-owner dengan "Hanya owner".
- `recordSale` dan `restock` menolak bukan-staff dan staff yang dinonaktifkan ("Bukan staff aktif").
- Anti refund-ganda: refund kedua revert "Transaksi sudah direfund"; blok refund dan blok genesis tidak bisa direfund.
- Harga transaksi disimpan sebagai snapshot, sehingga `setProductPrice` tidak mengubah catatan lama.
- `verifyChain()` tetap valid setelah rangkaian penjualan dan refund.
