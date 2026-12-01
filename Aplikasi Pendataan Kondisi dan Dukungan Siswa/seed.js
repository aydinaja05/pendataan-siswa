const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function seedDatabase() {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'pendataan_siswa'
  });

  try {
   
    const passSiswa1 = await bcrypt.hash('siswa123', 10);
    const passSiswa2 = await bcrypt.hash('siswa456', 10);
    const passPetugas = await bcrypt.hash('petugas123', 10);

    
    const query = `
      INSERT INTO users (nama, username, password, role, kelas) 
      VALUES (?, ?, ?, ?, ?)
    `;

    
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

seedDatabase();