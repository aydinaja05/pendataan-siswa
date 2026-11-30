const bcrypt = require('bcrypt');
const pool = require('../config/db');

exports.getLogin = (req, res) => {
  if (req.session.user) {
    return res.redirect(req.session.user.role === 'petugas' ? '/petugas/dashboard' : '/siswa/pengajuan');
  }
  res.render('login', { error: null });
};

exports.postLogin = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.render('login', { error: 'Username dan password wajib diisi.' });
  }

  try {
    // Query berparameter (?) untuk mencegah SQL Injection
    const [rows] = await pool.execute(
      'SELECT id, nama, username, password, role, kelas FROM users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return res.render('login', { error: 'Username atau password salah.' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.render('login', { error: 'Username atau password salah.' });
    }

    // Simpan identitas ke session
    req.session.user = {
      id: user.id,
      nama: user.nama,
      username: user.username,
      role: user.role,
      kelas: user.kelas
    };

    // Catat ke audit_log sesuai ketentuan soal
    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
      [user.id, 'login', null]
    );

    if (user.role === 'petugas') {
      return res.redirect('/petugas/dashboard');
    }
    return res.redirect('/siswa/pengajuan');
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan pada server.');
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};