const bcrypt = require('bcrypt');
const pool = require('../config/db');

exports.getRegister = (req, res) => {
  res.render('register', { error: null });
};

exports.postRegister = async (req, res) => {
  const { nama, kelas, username, password } = req.body;
  try {
    const [existing] = await pool.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.render('register', { error: 'Username sudah digunakan, pilih username lain.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.execute(
      'INSERT INTO users (username, password, nama, kelas, role) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, nama, kelas, 'siswa']
    );

    res.redirect('/login');
  } catch (err) {
    console.error(err);
    res.render('register', { error: 'Gagal mendaftarkan akun. Coba lagi.' });
  }
};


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

    
    req.session.user = {
      id: user.id,
      nama: user.nama,
      username: user.username,
      role: user.role,
      kelas: user.kelas
    };

    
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