// test/Audit13.test.js — Audit akses ComLedger (Pertemuan 13)
// Jalankan: npx hardhat test test/Audit13.test.js
// Akun:
//   pemilik     = deployer (owner, Admin)
//   kasir       = staff aktif ber-role Cashier (didaftarkan owner lewat setStaff)
//   bukanStaff  = akun biasa, tidak terdaftar
//   pemilikBaru = tujuan transferOwnership
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Audit 13 - Akses ComLedger", function () {
  let kontrak, pemilik, kasir, bukanStaff, pemilikBaru;

  const ROLE_CASHIER = 1;
  const ROLE_ADMIN = 2;
  const STATUS_BERHASIL = 0;
  const STATUS_DIREFUND = 1;

  // Input penjualan standar: produk 1 (B550, Rp1.750.000), aksesori 1 (HDMI, Rp100.000), qty 2
  const inputJual = {
    buyer: "Budi",
    productId: 1,
    quantity: 2,
    accessoryIds: [1],
    location: "Cirebon",
  };

  beforeEach(async function () {
    [pemilik, kasir, bukanStaff, pemilikBaru] = await ethers.getSigners();
    const Pabrik = await ethers.getContractFactory("ComLedger");
    kontrak = await Pabrik.deploy();

    // Setup: owner mengisi katalog contoh (6 produk, 5 aksesori;
    // produk 1 stok 10) dan mendaftarkan kasir.
    await kontrak.connect(pemilik).seedSampleCatalog();
    await kontrak.connect(pemilik).setStaff(kasir.address, "Kasir Satu", ROLE_CASHIER, true);
  });

  // ------------------------------------------------------------------
  // Fungsi onlyOwner
  // ------------------------------------------------------------------
  describe("Fungsi onlyOwner", function () {
    it("bukan-owner (kasir) DITOLAK addProduct, addAccessory, seedSampleCatalog", async function () {
      await expect(
        kontrak.connect(kasir).addProduct(0, "Mobo X", 1000000, 5)
      ).to.be.revertedWith("Hanya owner");
      await expect(
        kontrak.connect(kasir).addAccessory("Kabel LAN", 20000)
      ).to.be.revertedWith("Hanya owner");
      await expect(
        kontrak.connect(kasir).seedSampleCatalog()
      ).to.be.revertedWith("Hanya owner");
    });

    it("bukan-owner (kasir) DITOLAK setProductPrice dan setProductActive", async function () {
      await expect(
        kontrak.connect(kasir).setProductPrice(1, 1)
      ).to.be.revertedWith("Hanya owner");
      await expect(
        kontrak.connect(kasir).setProductActive(1, false)
      ).to.be.revertedWith("Hanya owner");
    });

    it("bukan-owner (kasir) DITOLAK setStaff dan transferOwnership", async function () {
      await expect(
        kontrak.connect(kasir).setStaff(bukanStaff.address, "Palsu", ROLE_ADMIN, true)
      ).to.be.revertedWith("Hanya owner");
      await expect(
        kontrak.connect(kasir).transferOwnership(kasir.address)
      ).to.be.revertedWith("Hanya owner");
    });

    it("owner BOLEH setProductPrice; transaksi lama tidak berubah (snapshot)", async function () {
      await kontrak.connect(kasir).recordSale(inputJual); // blok 2
      await kontrak.connect(pemilik).setProductPrice(1, 2000000);
      expect((await kontrak.products(1)).price).to.equal(2000000n);
      const blok = await kontrak.getBlock(2);
      expect(blok.sale.unitPrice).to.equal(1750000n);
    });

    it("setStaff menolak akun owner sendiri, alamat 0, nama kosong, dan Role.None", async function () {
      await expect(
        kontrak.connect(pemilik).setStaff(pemilik.address, "X", ROLE_ADMIN, true)
      ).to.be.revertedWith("Akun tidak valid");
      await expect(
        kontrak.connect(pemilik).setStaff(ethers.ZeroAddress, "X", ROLE_CASHIER, true)
      ).to.be.revertedWith("Akun tidak valid");
      await expect(
        kontrak.connect(pemilik).setStaff(bukanStaff.address, "", ROLE_CASHIER, true)
      ).to.be.revertedWith("Input tidak valid");
      await expect(
        kontrak.connect(pemilik).setStaff(bukanStaff.address, "X", 0, true)
      ).to.be.revertedWith("Input tidak valid");
    });
  });

  // ------------------------------------------------------------------
  // Fungsi onlyStaff
  // ------------------------------------------------------------------
  describe("Fungsi onlyStaff", function () {
    it("bukan-staff DITOLAK recordSale dan restock (revert)", async function () {
      await expect(
        kontrak.connect(bukanStaff).recordSale(inputJual)
      ).to.be.revertedWith("Bukan staff aktif");
      await expect(
        kontrak.connect(bukanStaff).restock(1, 5)
      ).to.be.revertedWith("Bukan staff aktif");
    });

    it("kasir BOLEH recordSale: stok berkurang, total = (harga + aksesori) x qty", async function () {
      await kontrak.connect(kasir).recordSale(inputJual);
      expect(await kontrak.getStock(1)).to.equal(8n);
      expect(Number(await kontrak.getChainLength())).to.equal(2); // genesis + 1 penjualan
      const blok = await kontrak.getBlock(2);
      expect(blok.sale.total).to.equal(3700000n); // (1.750.000 + 100.000) x 2
      expect(blok.sale.recordedBy).to.equal(kasir.address);
      expect(Number(blok.sale.status)).to.equal(STATUS_BERHASIL);
    });

    it("staff yang dinonaktifkan owner DITOLAK recordSale", async function () {
      await kontrak.connect(pemilik).setStaff(kasir.address, "Kasir Satu", ROLE_CASHIER, false);
      await expect(
        kontrak.connect(kasir).recordSale(inputJual)
      ).to.be.revertedWith("Bukan staff aktif");
    });

    it("recordSale menolak input tidak valid", async function () {
      await expect(
        kontrak.connect(kasir).recordSale({ ...inputJual, buyer: "" })
      ).to.be.revertedWith("Nama pembeli wajib diisi");
      await expect(
        kontrak.connect(kasir).recordSale({ ...inputJual, location: "" })
      ).to.be.revertedWith("Lokasi wajib diisi");
      await expect(
        kontrak.connect(kasir).recordSale({ ...inputJual, quantity: 0 })
      ).to.be.revertedWith("Jumlah harus lebih dari nol");
      await expect(
        kontrak.connect(kasir).recordSale({ ...inputJual, quantity: 11 })
      ).to.be.revertedWith("Stok tidak mencukupi");
      await expect(
        kontrak.connect(kasir).recordSale({ ...inputJual, productId: 99 })
      ).to.be.revertedWith("Produk tidak ditemukan");
    });

    it("recordSale DITOLAK untuk produk nonaktif", async function () {
      await kontrak.connect(pemilik).setProductActive(1, false);
      await expect(
        kontrak.connect(kasir).recordSale(inputJual)
      ).to.be.revertedWith("Produk tidak aktif");
    });

    it("restock menolak amount 0", async function () {
      await expect(
        kontrak.connect(kasir).restock(1, 0)
      ).to.be.revertedWith("Jumlah harus lebih dari nol");
    });
  });

  // ------------------------------------------------------------------
  // Refund
  // ------------------------------------------------------------------
  describe("refundSale", function () {
    beforeEach(async function () {
      await kontrak.connect(kasir).recordSale(inputJual); // blok 2, stok 10 -> 8
    });

    it("kasir DITOLAK refundSale (hanya owner)", async function () {
      await expect(
        kontrak.connect(kasir).refundSale(2)
      ).to.be.revertedWith("Hanya owner");
    });

    it("owner BOLEH refundSale: stok kembali, status Direfund, blok refund tercatat", async function () {
      await kontrak.connect(pemilik).refundSale(2);
      expect(await kontrak.getStock(1)).to.equal(10n);
      expect(Number(await kontrak.getStatusTransaksi(2))).to.equal(STATUS_DIREFUND);
      expect(await kontrak.isRefunded(2)).to.equal(true);
      expect(Number(await kontrak.getChainLength())).to.equal(3);
      const blokRefund = await kontrak.getBlock(3);
      expect(Number(blokRefund.sale.refBlock)).to.equal(2);
      expect(Number(blokRefund.sale.status)).to.equal(STATUS_DIREFUND);
    });

    it("refund ganda DITOLAK (revert)", async function () {
      await kontrak.connect(pemilik).refundSale(2);
      await expect(
        kontrak.connect(pemilik).refundSale(2)
      ).to.be.revertedWith("Transaksi sudah direfund");
    });

    it("blok refund dan blok genesis TIDAK bisa direfund", async function () {
      await kontrak.connect(pemilik).refundSale(2); // menghasilkan blok 3
      await expect(
        kontrak.connect(pemilik).refundSale(3)
      ).to.be.revertedWith("Bukan transaksi penjualan");
      await expect(
        kontrak.connect(pemilik).refundSale(1)
      ).to.be.revertedWith("Transaksi tidak ditemukan");
      await expect(
        kontrak.connect(pemilik).refundSale(99)
      ).to.be.revertedWith("Transaksi tidak ditemukan");
    });

    it("rantai blok tetap valid setelah penjualan dan refund", async function () {
      await kontrak.connect(pemilik).refundSale(2);
      const [valid, indeksRusak] = await kontrak.verifyChain();
      expect(valid).to.equal(true);
      expect(Number(indeksRusak)).to.equal(0);
    });
  });

  // ------------------------------------------------------------------
  // TEMUAN
  // ------------------------------------------------------------------
  describe("Temuan", function () {
    it("TEMUAN T1: kasir (Cashier) bisa restock tanpa batas, tanpa persetujuan owner", async function () {
      await kontrak.connect(kasir).restock(1, 1000000);
      expect(await kontrak.getStock(1)).to.equal(1000010n); // 10 + 1.000.000
    });

    it("TEMUAN T2: setelah transferOwnership, pemilik lama masih staff Admin aktif", async function () {
      await kontrak.connect(pemilik).transferOwnership(pemilikBaru.address);
      expect(await kontrak.owner()).to.equal(pemilikBaru.address);

      // Hak owner sudah hilang...
      await expect(
        kontrak.connect(pemilik).addAccessory("Kabel LAN", 20000)
      ).to.be.revertedWith("Hanya owner");

      // ...tetapi status staff pemilik lama TIDAK dicabut.
      const staffLama = await kontrak.staffs(pemilik.address);
      expect(staffLama.active).to.equal(true);
      expect(Number(staffLama.role)).to.equal(ROLE_ADMIN);

      // Akibatnya pemilik lama masih bisa menulis ke buku besar.
      await kontrak.connect(pemilik).restock(1, 5);
      await kontrak.connect(pemilik).recordSale(inputJual);
      expect(Number(await kontrak.getChainLength())).to.equal(2);
    });

    it("TEMUAN T2b: transferOwnership berlaku seketika ke alamat mana pun (tanpa konfirmasi penerima)", async function () {
      await kontrak.connect(pemilik).transferOwnership(bukanStaff.address);
      expect(await kontrak.owner()).to.equal(bukanStaff.address);
      // Owner lama tidak bisa membatalkan.
      await expect(
        kontrak.connect(pemilik).transferOwnership(pemilik.address)
      ).to.be.revertedWith("Hanya owner");
    });
  });
});