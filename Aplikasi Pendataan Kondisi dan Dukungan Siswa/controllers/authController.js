const pool = require('../config/db');
const bcrypt = require('bcrypt');

exports.getLogin = (req, res) => {
  res.render('login', {
    error: null,
    success: req.query.registered ? 'Registrasi berhasil! Silakan login dengan akun baru Anda.' : null
  });
};

exports.postLogin = async (req, res) => {
  const { username, password } = req.body;

  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);

    if (rows.length === 0) {
      return res.render('login', { error: 'Username tidak ditemukan.', success: null });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.render('login', { error: 'Password salah.', success: null });
    }

    req.session.user = {
      id: user.id,
      nama: user.nama,
      username: user.username,
      role: user.role,
      kelas: user.kelas
    };

    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
      [user.id, 'login', `${user.nama} (${user.role}) berhasil login ke sistem`]
    );

    if (user.role === 'petugas') {
      return res.redirect('/petugas/dashboard');
    } else {
      return res.redirect('/siswa/pengajuan');
    }
  } catch (err) {
    console.error('Error postLogin:', err);
    res.status(500).send('Terjadi kesalahan saat proses login: ' + err.message);
  }
};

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

    const [result] = await pool.execute(
      'INSERT INTO users (nama, username, password, role, kelas) VALUES (?, ?, ?, ?, ?)',
      [nama, username, hashedPassword, 'siswa', kelas]
    );

    await pool.execute(
      'INSERT INTO audit_log (user_id, aksi, keterangan) VALUES (?, ?, ?)',
      [result.insertId, 'tambah', `Akun siswa baru terdaftar: ${nama} (${kelas})`]
    );

    res.redirect('/login?registered=1');
  } catch (err) {
    console.error('Error postRegister:', err);
    res.render('register', { error: 'Gagal mendaftarkan akun: ' + err.message });
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};