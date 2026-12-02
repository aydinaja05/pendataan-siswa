const pool = require('../config/db');

exports.getDashboard = async (req, res) => {
  try {
    const [pengajuanList] = await pool.execute(`
      SELECT p.*, u.nama, u.kelas 
      FROM pengajuan p 
      JOIN users u ON p.user_id = u.id 
      ORDER BY p.updated_at DESC
    `);

    const stats = {
      belumDitinjau: pengajuanList.filter(p => p.status === 'belum_ditinjau').length,
      perluKomunikasi: pengajuanList.filter(p => p.status === 'perlu_komunikasi').length,
      dirujukBK: pengajuanList.filter(p => p.status === 'dirujuk_bk').length,
      dalamPendampingan: pengajuanList.filter(p => p.status === 'dalam_pendampingan').length,
      selesai: pengajuanList.filter(p => p.status === 'selesai').length,
    };

    res.render('petugas/dashboard', {
      user: req.session.user,
      stats
    });
  } catch (err) {
    console.error('Error getDashboard:', err);
    res.status(500).send('Terjadi kesalahan saat memuat dashboard petugas.');
  }
};

exports.getDaftarPengajuan = async (req, res) => {
  try {
    const [pengajuanList] = await pool.execute(`
      SELECT p.*, u.nama, u.kelas 
      FROM pengajuan p 
      JOIN users u ON p.user_id = u.id 
      ORDER BY p.updated_at DESC
    `);

    res.render('petugas/daftar_pengajuan', {
      user: req.session.user,
      pengajuanList
    });
  } catch (err) {
    console.error('Error getDaftarPengajuan:', err);
    res.status(500).send('Terjadi kesalahan saat memuat daftar pengajuan.');
  }
};

exports.postTindakLanjut = async (req, res) => {
  const { id } = req.params;
  const { status, pesan_siswa, catatan_internal } = req.body;
  const petugasId = req.session.user.id;

  try {
    await pool.execute(
      `UPDATE pengajuan 
       SET status = ?, pesan_siswa = ?, catatan_internal = ?, updated_at = NOW() 
       WHERE id = ?`,
      [status, pesan_siswa, catatan_internal, id]
    );

    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
      [petugasId, 'ubah', `Petugas memperbarui status pengajuan ID #${id} menjadi ${status}`]
    );

    res.redirect('/petugas/pengajuan');
  } catch (err) {
    console.error('Error postTindakLanjut:', err);
    res.status(500).send('Gagal menyimpan tindak lanjut.');
  }
};

exports.exportPdf = async (req, res) => {
  try {
    const [pengajuanList] = await pool.execute(`
      SELECT p.*, u.nama, u.kelas 
      FROM pengajuan p 
      JOIN users u ON p.user_id = u.id 
      ORDER BY u.kelas ASC, u.nama ASC
    `);

    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
      [req.session.user.id, 'ekspor', 'Petugas membuka cetak laporan rekap']
    );

    res.render('petugas/laporan_pdf', {
      user: req.session.user,
      pengajuanList
    });
  } catch (err) {
    console.error('Error exportPdf:', err);
    res.status(500).send('Gagal memuat halaman laporan.');
  }
};

exports.getAuditLog = async (req, res) => {
  try {
    const [logs] = await pool.execute(`
      SELECT a.*, u.nama, u.username, u.role 
      FROM audit_log a 
      LEFT JOIN users u ON a.user_id = u.id 
      ORDER BY a.id DESC
    `);

    res.render('petugas/audit_log', {
      user: req.session.user,
      logs
    });
  } catch (err) {
    console.error('Error getAuditLog:', err);
    res.status(500).send('Gagal memuat riwayat audit log.');
  }
};