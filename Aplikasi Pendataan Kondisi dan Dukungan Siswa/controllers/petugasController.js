const pool = require('../config/db');
const PDFDocument = require('pdfkit'); 

exports.getDashboard = async (req, res) => {
  try {
    const [pengajuanList] = await pool.execute(`
      SELECT p.*, u.nama, u.kelas 
      FROM pengajuan p 
      JOIN users u ON p.user_id = u.id 
      ORDER BY p.updated_at DESC
    `);

    const stats = {
      belumDitinjau: pengajuanList.filter(p => p.status === 'Belum Ditinjau').length,
      perluKomunikasi: pengajuanList.filter(p => p.status === 'Perlu Komunikasi').length,
      dirujukBK: pengajuanList.filter(p => p.status === 'Dirujuk BK').length,
      dalamPendampingan: pengajuanList.filter(p => p.status === 'Dalam Pendampingan').length,
      selesai: pengajuanList.filter(p => p.status === 'Selesai').length,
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

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Rekap-Pendataan-Siswa.pdf"');
    doc.pipe(res);

    doc.fontSize(16).font('Helvetica-Bold').text('LAPORAN REKAPITULASI KONDISI & DUKUNGAN SISWA', { align: 'center' });
    doc.fontSize(11).font('Helvetica').text('SMKN 8 Malang', { align: 'center' });
    doc.moveDown(1.5);

    pengajuanList.forEach((item, i) => {
      doc.fontSize(11).font('Helvetica-Bold').text(`${i + 1}. ${item.nama} (${item.kelas}) - Status: ${item.status}`);
      doc.fontSize(9.5).font('Helvetica')
        .text(`   Alamat: ${item.alamat}`)
        .text(`   Tinggal: ${item.status_tinggal} | Hunian: ${item.kondisi_hunian} | Keluarga: ${item.kondisi_keluarga}`)
        .text(`   Kendala: ${item.kendala || '-'}`)
        .text(`   Arahan Petugas: ${item.pesan_siswa || '-'}`);
      doc.moveDown(0.8);
    });

    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
      [req.session.user.id, 'ekspor', 'Petugas mengunduh laporan rekap PDF']
    );

    doc.end();
  } catch (err) {
    console.error('Error exportPdf:', err);
    res.status(500).send('Gagal mengekspor PDF.');
  }
};