# INTEGRASI FRONT END DAN WEB3 #

## Langkah Praktikum ##

1. Cek Instalasi Node dan NPM (node -v, npm -v)
2. Jika belum tersedia instal via https://nodejs.org/en/download
3. bukti node Js dan NPM

<img src="npmnode3.png" width=50% />

4. Buat folder baru nama dApps
5. Open Terminal dan CD ke dalam folder tersebut
   '''Bash
   mkdir dApps
   cd pertemuan_9/dApps
6. Inisiasi 
npm init -y
7. Install framwork hardhat
npm install --save-dev hardhat

8. Menjalankan Hardhat (npx hardhat --init )

<img src="hardhat.png" width=50% />

9. Unduh daan tempatkan FIle snart contract yang sudah dibuat di Remix ke folder COntracts

<img src="contracts.png" width=50% />

10. Compile Projek dApps dengan perintah (npx hardhat compile)

<img src="compile.png" width=50% />

11. Menjalankan Node untuk mendapatkan aktor dan address (npx hardhat -->node)

<img src="node.png" width=50% />

12. Membuat file deploy.js

<img src="deploy.png" width=50% />

13. Deploy node ke Local npx hardhat run scripts/deploy.js --network localhost

<img src="npxdelpuscripstsrun.png" width=50% />

14. Membuat File Index.html


15. Install Extension MetaMask

<img src="metamask.png" width=50% />

16. Login / Create Akun Oath GMail

<img src="login.png" width=50% />

16. Create Custom Network dengan nama Hardhat Local

<img src="hradhatcc.png" width=50% />

17. Import Custom account via private key

<img src="import.png" width=50% />

18. Jalankan index.html (npx serve .)

<img src="serve.png" width=50% />

19. Hasil sudah connect

<img src="KONEKSIBERHASIL.png" width=50% />

20. Hubungkan Contract pada app.js memakai alamat kontrak dari npx deploy.js 

21. Tambah Elemen HTML di index.html

<img src="UpdateHtml.png" width=50% />

22. Melengkapi kode app.js dengan menambahkan function, enum, dan alamat kontrak dari ComLedger.sol

<img src="appUpdate.png" width=50% />

23. Hasil UI Web saat sudah Berhasil

<img src="konekPert10.png" width=50% />

24. Desain UI Web untuk Smart Contract menggunakan global.css 

<img src="pert11-12Done.png" width=50% />
<img src="bukuBesar.png" width=50% />
<img src="Desain.png" width=50% />
<img src="feed.png" width=50% />
<img src="katalog.png" width=50% />
<img src="penjualan.png" width=50% />
<img src="webdepan.png" width=50% />

