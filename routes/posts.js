
const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   POST /api/posts
// @desc    Crear una nueva publicación (servicio o vacante)
// @access  Private
router.post(
  '/',
  [
    authMiddleware,
    body('tipo', 'El tipo de publicación es requerido').isIn(['servicio', 'vacante']),
    body('titulo', 'El título es requerido').not().isEmpty(),
    body('descripcion', 'La descripción es requerida').not().isEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { tipo, titulo, descripcion, ubicacion, salario, tipo_contrato, categoria } = req.body;
    const usuarioId = req.user.id; // Del token JWT

    try {
      // Validar rol del usuario (opcional pero recomendado)
      const userRole = await db.query('SELECT r.nombre FROM roles r JOIN usuarios u ON u.rol_id = r.id WHERE u.id = $1', [usuarioId]);
      const role = userRole.rows[0].nombre;

      if (tipo === 'servicio' && (role !== 'trabajador' && role !== 'mixto')) {
        return res.status(403).json({ msg: 'No tienes permiso para publicar servicios.' });
      }
      if (tipo === 'vacante' && (role !== 'empleador' && role !== 'mixto')) {
        return res.status(403).json({ msg: 'No tienes permiso para publicar vacantes.' });
      }

      const newPost = await db.query(
        `INSERT INTO publicaciones (usuario_id, tipo, titulo, descripcion, ubicacion, salario, tipo_contrato, categoria)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [usuarioId, tipo, titulo, descripcion, ubicacion, salario, tipo_contrato, categoria]
      );

      res.status(201).json(newPost.rows[0]);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Error del servidor');
    }
  }
);

// @route   GET /api/posts
// @desc    Obtener todas las publicaciones activas (para el feed)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const feed = await db.query(
      `SELECT p.*, u.nombre as autor, pr.foto_perfil_url
       FROM publicaciones p
       JOIN usuarios u ON p.usuario_id = u.id
       LEFT JOIN perfiles pr ON u.id = pr.usuario_id
       WHERE p.activa = TRUE
       ORDER BY p.fecha_publicacion DESC`
    );

    res.json(feed.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

// @route   POST /api/posts/:id/apply
// @desc    Postularse a una vacante
// @access  Private (solo trabajadores)
router.post('/:id/apply', authMiddleware, async (req, res) => {
  try {
    const postulanteId = req.user.id;
    const publicacionId = req.params.id;

    // 1. Verificar el rol del postulante
    const userRoleQuery = await db.query('SELECT r.nombre FROM roles r JOIN usuarios u ON u.rol_id = r.id WHERE u.id = $1', [postulanteId]);
    const role = userRoleQuery.rows[0]?.nombre;
    if (role !== 'trabajador' && role !== 'mixto') {
      return res.status(403).json({ msg: 'Solo los trabajadores pueden postularse a vacantes.' });
    }

    // 2. Verificar que la publicación sea una vacante
    const postQuery = await db.query('SELECT tipo FROM publicaciones WHERE id = $1', [publicacionId]);
    const postType = postQuery.rows[0]?.tipo;
    if (postType !== 'vacante') {
      return res.status(400).json({ msg: 'Solo puedes postularte a publicaciones de tipo "vacante".' });
    }

    // 3. Crear la postulación
    const newApplication = await db.query(
      'INSERT INTO postulaciones (publicacion_id, postulante_id) VALUES ($1, $2) RETURNING *',
      [publicacionId, postulanteId]
    );

    res.status(201).json({ msg: 'Postulación exitosa', application: newApplication.rows[0] });

  } catch (err) {
    console.error(err.message);
    // Error de restricción UNIQUE (el usuario ya se postuló)
    if (err.code === '23505') {
      return res.status(400).json({ msg: 'Ya te has postulado a esta vacante.' });
    }
    res.status(500).send('Error del servidor');
  }
});

module.exports = router;
