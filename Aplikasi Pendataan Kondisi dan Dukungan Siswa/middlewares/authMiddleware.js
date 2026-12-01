exports.isAuthenticated = (req, res, next) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  next();
};

exports.hasRole = (role) => {
  return (req, res, next) => {
    if (!req.session.user || req.session.user.role !== role) {
      return res.status(403).send('Akses Ditolak: Anda tidak memiliki izin membuka halaman ini.');
    }
    next();
  };
};