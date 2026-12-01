const express = require('express');
const router = express.Router();
const siswaController = require('../controllers/siswaController');
const { isAuthenticated, hasRole } = require('../middlewares/authMiddleware');

router.use(isAuthenticated, hasRole('siswa'));

router.get('/pengajuan', siswaController.getPengajuan);
router.post('/pengajuan', siswaController.postPengajuan);

module.exports = router;