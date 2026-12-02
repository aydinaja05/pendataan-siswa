const express = require('express');
const router = express.Router();
const siswaController = require('../controllers/siswaController');

router.use((req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  if (req.session.user.role !== 'siswa') {
    return res.status(403).send('Akses ditolak. Halaman khusus siswa.');
  }
  next();
});

router.get('/pengajuan', siswaController.getPengajuan);
router.post('/pengajuan', siswaController.postPengajuan);

module.exports = router;