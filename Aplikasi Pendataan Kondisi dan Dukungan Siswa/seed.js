const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function seedDatabase() {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', // Kosongkan jika MySQL Laragon tidak memakai password
    database: 'pendataan_siswa'
  });

  try {
    // Enkripsi password dummy menggunakan bcrypt
    const passSiswa1 = await bcrypt.hash('siswa123', 10);
    const passSiswa2 = await bcrypt.hash('siswa456', 10);
    const passPetugas = await bcrypt.hash('petugas123', 10);

    // Query parameterized (?) sesuai aturan soal
    const query = `
      INSERT INTO users (nama, username, password, role, kelas) 
      VALUES (?, ?, ?, ?, ?)
    `;

    // Masukkan minimal 2 akun siswa dan 1 akun petugas
    await pool.execute(query, ['Budi Santoso', 'siswa1', passSiswa1, 'siswa', 'XI RPL C']);
    await pool.execute(query, ['Siti Aminah', 'siswa2', passSiswa2, 'siswa', 'XI RPL C']);
    await pool.execute(query, ['Pak Hendra BK', 'petugas1', passPetugas, 'petugas', null]);

    console.log('Seeding akun dummy berhasil!');
  } catch (error) {
    console.error('Gagal melakukan seeding:', error.message);
  } finally {
    await pool.end();
  }
}

// Memanggil fungsi agar langsung dieksekusi saat dijalankan
seedDatabase();