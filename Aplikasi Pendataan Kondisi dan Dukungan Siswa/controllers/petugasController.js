const pool = require('../config/db');

exports.getDashboard = async (req, res) => {
  const userId = req.session.user.id;

  try {
    // 1. Ringkasan jumlah per status TANPA nama atau alamat (Poin 7e)
    const [rekapRows] = await pool.execute(
      'SELECT status, COUNT(*) AS total FROM pengajuan GROUP BY status'
    );
    const ringkasan = {
      belum_ditinjau: 0,
      perlu_komunikasi: 0,
      dirujuk_bk: 0,
      dalam_pendampingan: 0,
      selesai: 0
    };
    rekapRows.forEach(r => {
      ringkasan[r.status] = r.total;
    });

    // 2. Daftar lengkap pengajuan beserta identitas siswa (Poin 7d)
    const [daftarPengajuan] = await pool.execute(
      `SELECT p.*, u.nama, u.username, u.kelas 
       FROM pengajuan p 
       JOIN users u ON p.user_id = u.id 
       ORDER BY p.updated_at DESC`
    );

    // 3. Riwayat Audit Log terbaru (Poin 7f)
    const [auditLogs] = await pool.execute(
      `SELECT a.id, a.aksi, a.pengajuan_id, a.waktu, u.nama, u.role 
       FROM audit_log a 
       JOIN users u ON a.user_id = u.id 
       ORDER BY a.waktu DESC LIMIT 30`
    );

    // Catat aksi 'lihat' oleh petugas ke audit_log
    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
      [userId, 'lihat', null]
    );

    res.render('petugas/dashboard', {
      user: req.session.user,
      ringkasan,
      daftarPengajuan,
      auditLogs,
      message: req.query.sukses ? 'Tindak lanjut pengajuan berhasil diperbarui!' : null
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Gagal memuat dashboard petugas.');
  }
};

exports.postTindakLanjut = async (req, res) => {
  const userId = req.session.user.id;
  const pengajuanId = req.params.id;
  const { status, pesan_siswa, catatan_internal } = req.body;

  const validStatus = ['belum_ditinjau', 'perlu_komunikasi', 'dirujuk_bk', 'dalam_pendampingan', 'selesai'];
  if (!validStatus.includes(status)) {
    return res.status(400).send('Status tindak lanjut tidak valid.');
  }

  try {
    await pool.execute(
      `UPDATE pengajuan 
       SET status = ?, pesan_siswa = ?, catatan_internal = ? 
       WHERE id = ?`,
      [status, pesan_siswa || null, catatan_internal || null, pengajuanId]
    );

    // Catat aksi 'ubah' ke audit_log (Poin 7f)
    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
      [userId, 'ubah', pengajuanId]
    );

    res.redirect('/petugas/dashboard?sukses=1');
  } catch (err) {
    console.error(err);
    res.status(500).send('Gagal memperbarui tindak lanjut.');
  }
};

exports.eksporPdf = async (req, res) => {
  const userId = req.session.user.id;

  try {
    // Rekap jumlah per status TANPA nama atau alamat (Poin 7e)
    const [rekapRows] = await pool.execute(
      'SELECT status, COUNT(*) AS total FROM pengajuan GROUP BY status'
    );

    const ringkasan = {
      belum_ditinjau: 0,
      perlu_komunikasi: 0,
      dirujuk_bk: 0,
      dalam_pendampingan: 0,
      selesai: 0
    };
    rekapRows.forEach(r => {
      ringkasan[r.status] = r.total;
    });

    // Catat aksi 'ekspor' ke audit_log (Poin 7f)
    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
      [userId, 'ekspor', null]
    );

    res.render('petugas/laporan_pdf', {
      user: req.session.user,
      ringkasan,
      tanggalCetak: new Date().toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric'
      })
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Gagal menyiapkan laporan PDF.');
  }
};