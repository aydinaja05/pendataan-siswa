const express = require('express');
const router = express.Router();
const petugasController = require('../controllers/petugasController');

router.use((req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  if (req.session.user.role !== 'petugas') {
    return res.status(403).send('Akses ditolak. Halaman khusus petugas.');
  }
  next();
});

router.get('/dashboard', petugasController.getDashboard);
router.get('/pengajuan', petugasController.getDaftarPengajuan);
router.post('/pengajuan/:id', petugasController.postTindakLanjut);
router.get('/export-pdf', petugasController.exportPdf);
router.get('/audit-log', petugasController.getAuditLog);

module.exports = router;