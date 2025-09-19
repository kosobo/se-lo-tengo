
const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

// @route   GET /api/history/my-applications
// @desc    Obtener las vacantes a las que me he postulado
// @access  Private (trabajadores)
router.get('/my-applications', authMiddleware, async (req, res) => {
  try {
    const postulanteId = req.user.id;
    const applications = await db.query(
      `SELECT p.id, p.titulo, p.tipo_contrato, pos.fecha_postulacion, pos.estado
       FROM postulaciones pos
       JOIN publicaciones p ON pos.publicacion_id = p.id
       WHERE pos.postulante_id = $1
       ORDER BY pos.fecha_postulacion DESC`,
      [postulanteId]
    );
    res.json(applications.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

// @route   GET /api/history/my-posts-applicants
// @desc    Obtener los postulantes a mis vacantes publicadas
// @access  Private (empleadores)
router.get('/my-posts-applicants', authMiddleware, async (req, res) => {
  try {
    const empleadorId = req.user.id;
    const applicants = await db.query(
      `SELECT
         p.id as publicacion_id, p.titulo,
         u.id as postulante_id, u.nombre as postulante_nombre,
         pr.foto_perfil_url,
         pos.id as postulacion_id, pos.fecha_postulacion, pos.estado
       FROM postulaciones pos
       JOIN publicaciones p ON pos.publicacion_id = p.id
       JOIN usuarios u ON pos.postulante_id = u.id
       LEFT JOIN perfiles pr ON u.id = pr.usuario_id
       WHERE p.usuario_id = $1
       ORDER BY p.id, pos.fecha_postulacion DESC`,
      [empleadorId]
    );
    res.json(applicants.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

module.exports = router;
