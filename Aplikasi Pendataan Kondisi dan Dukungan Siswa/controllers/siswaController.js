const pool = require('../config/db');

exports.getPengajuan = async (req, res) => {
  const userId = req.session.user.id;

  try {
    // Sengaja TIDAK memilih catatan_internal sesuai aturan poin 7c
    const [rows] = await pool.execute(
      `SELECT id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, status, pesan_siswa, updated_at 
       FROM pengajuan WHERE user_id = ?`,
      [userId]
    );

    const pengajuan = rows.length > 0 ? rows[0] : null;

    if (pengajuan) {
      await pool.execute(
        'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
        [userId, 'lihat', pengajuan.id]
      );
    }

    res.render('siswa/pengajuan', {
      user: req.session.user,
      pengajuan,
      message: req.query.sukses ? 'Data pengajuan berhasil disimpan!' : null,
      error: null
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Gagal memuat data pengajuan.');
  }
};

exports.postPengajuan = async (req, res) => {
  const userId = req.session.user.id;
  const { alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala } = req.body;

  // Validasi server-side (poin 7b)
  const validTinggal = ['bersama_orang_tua', 'wali_keluarga', 'kos', 'lainnya', 'tidak_ingin_menjawab'];
  const validHunian = ['layak', 'cukup', 'perlu_perbaikan', 'tidak_ingin_menjawab'];
  const validKeluarga = ['tinggal_dengan_orang_tua', 'salah_satu_orang_tua', 'wali_keluarga', 'lainnya', 'tidak_ingin_menjawab'];

  if (
    !alamat || alamat.trim() === '' ||
    !validTinggal.includes(status_tinggal) ||
    !validHunian.includes(kondisi_hunian) ||
    !validKeluarga.includes(kondisi_keluarga)
  ) {
    return res.render('siswa/pengajuan', {
      user: req.session.user,
      pengajuan: req.body,
      message: null,
      error: 'Harap lengkapi semua kolom wajib dengan pilihan yang valid.'
    });
  }

  try {
    const [existing] = await pool.execute('SELECT id FROM pengajuan WHERE user_id = ?', [userId]);
    let pengajuanId;

    if (existing.length > 0) {
      pengajuanId = existing[0].id;
      await pool.execute(
        `UPDATE pengajuan 
         SET alamat = ?, status_tinggal = ?, kondisi_hunian = ?, kondisi_keluarga = ?, kendala = ? 
         WHERE user_id = ?`,
        [alamat.trim(), status_tinggal, kondisi_hunian, kondisi_keluarga, kendala || null, userId]
      );
    } else {
      const [result] = await pool.execute(
        `INSERT INTO pengajuan (user_id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, alamat.trim(), status_tinggal, kondisi_hunian, kondisi_keluarga, kendala || null]
      );
      pengajuanId = result.insertId;
    }

    // Catat aksi ubah ke audit_log
    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
      [userId, 'ubah', pengajuanId]
    );

    res.redirect('/siswa/pengajuan?sukses=1');
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan saat menyimpan pengajuan.');
  }
};