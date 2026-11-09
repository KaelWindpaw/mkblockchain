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
