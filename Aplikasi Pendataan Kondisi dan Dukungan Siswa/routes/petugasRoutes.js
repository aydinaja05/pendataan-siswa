const express = require('express');
const router = express.Router();
const petugasController = require('../controllers/petugasController');
const { isAuthenticated, isPetugas } = require('../middlewares/authMiddleware');

router.use(isAuthenticated, isPetugas);

router.get('/dashboard', petugasController.getDashboard);
router.get('/pengajuan', petugasController.getDaftarPengajuan);
router.post('/pengajuan/:id', petugasController.postTindakLanjut);
router.get('/export-pdf', petugasController.exportPdf);

module.exports = router;