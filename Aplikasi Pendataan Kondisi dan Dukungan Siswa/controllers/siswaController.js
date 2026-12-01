const pool = require('../config/db');

exports.getPengajuan = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const [rows] = await pool.execute('SELECT * FROM pengajuan WHERE user_id = ? LIMIT 1', [userId]);

    res.render('siswa/pengajuan', {
      user: req.session.user,
      pengajuan: rows[0] || null,
      success: req.query.success ? 'Data pengajuan berhasil disimpan!' : null
    });
  } catch (err) {
    console.error('Error getPengajuan:', err);
    res.status(500).send('Gagal memuat halaman siswa: ' + err.message);
  }
};

exports.postPengajuan = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const { alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala } = req.body;

    const [existing] = await pool.execute('SELECT id FROM pengajuan WHERE user_id = ?', [userId]);

    if (existing.length > 0) {
      await pool.execute(
        `UPDATE pengajuan 
         SET alamat = ?, status_tinggal = ?, kondisi_hunian = ?, kondisi_keluarga = ?, kendala = ?, updated_at = NOW() 
         WHERE user_id = ?`,
        [alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala || null, userId]
      );

      await pool.execute(
        'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
        [userId, 'ubah', 'Siswa memperbarui data pengajuan kondisi diri']
      );
    } else {
      await pool.execute(
        `INSERT INTO pengajuan (user_id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, status) 
         VALUES (?, ?, ?, ?, ?, ?, 'belum_ditinjau')`,
        [userId, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala || null]
      );

      await pool.execute(
        'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
        [userId, 'tambah', 'Siswa mengirim pengajuan kondisi diri baru']
      );
    }

    res.redirect('/siswa/pengajuan?success=1');
  } catch (err) {
    console.error('Error postPengajuan:', err);
    res.status(500).send('Gagal menyimpan pengajuan: ' + err.message);
  }
};