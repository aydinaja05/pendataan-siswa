const express = require('express');
const router = express.Router();
const petugasController = require('../controllers/petugasController');
const { isAuthenticated, hasRole } = require('../middlewares/authMiddleware');

router.use(isAuthenticated, hasRole('petugas'));

router.get('/dashboard', petugasController.getDashboard);
router.post('/pengajuan/:id', petugasController.postTindakLanjut);
router.get('/ekspor', petugasController.eksporPdf);

module.exports = router;