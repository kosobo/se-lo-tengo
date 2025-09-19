
const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   POST /api/ratings
// @desc    Dejar una calificación para un trabajador
// @access  Private (solo empleadores)
router.post(
  '/',
  [
    authMiddleware,
    body('trabajador_id', 'Se requiere el ID del trabajador').isInt(),
    body('puntuacion', 'La puntuación debe ser un número entre 1 y 5').isInt({ min: 1, max: 5 }),
    body('comentario', 'El comentario es opcional').optional().isString(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const empleadorId = req.user.id;
    const { trabajador_id, puntuacion, comentario } = req.body;

    try {
      // 1. Verificar el rol del usuario que califica
      const userRoleQuery = await db.query('SELECT r.nombre FROM roles r JOIN usuarios u ON u.rol_id = r.id WHERE u.id = $1', [empleadorId]);
      const role = userRoleQuery.rows[0]?.nombre;

      if (role !== 'empleador' && role !== 'mixto') {
        return res.status(403).json({ msg: 'Solo los empleadores pueden dejar calificaciones.' });
      }

      // Opcional: Verificar que no califique a sí mismo
      if (Number(empleadorId) === Number(trabajador_id)) {
        return res.status(400).json({ msg: 'No puedes calificarte a ti mismo.' });
      }

      // 2. Insertar la calificación en la base de datos
      const newRating = await db.query(
        'INSERT INTO calificaciones (trabajador_id, empleador_id, puntuacion, comentario) VALUES ($1, $2, $3, $4) RETURNING *',
        [trabajador_id, empleadorId, puntuacion, comentario]
      );

      res.status(201).json(newRating.rows[0]);

    } catch (err) {
      console.error(err.message);
      // Manejar error de llave foránea (ej. si el trabajador_id no existe)
      if (err.code === '23503') {
        return res.status(404).json({ msg: 'El trabajador especificado no existe.' });
      }
      res.status(500).send('Error del servidor');
    }
  }
);

// @route   GET /api/ratings/:trabajador_id
// @desc    Obtener todas las calificaciones y el promedio de un trabajador
// @access  Public
router.get('/:trabajador_id', async (req, res) => {
  try {
    const { trabajador_id } = req.params;

    // Obtener todas las calificaciones con el nombre del empleador
    const ratingsQuery = db.query(
      `SELECT c.*, u.nombre as empleador_nombre
       FROM calificaciones c
       JOIN usuarios u ON c.empleador_id = u.id
       WHERE c.trabajador_id = $1
       ORDER BY c.fecha_calificacion DESC`,
      [trabajador_id]
    );

    // Calcular el promedio y el total de calificaciones
    const statsQuery = db.query(
      'SELECT AVG(puntuacion) as promedio, COUNT(id) as total FROM calificaciones WHERE trabajador_id = $1',
      [trabajador_id]
    );

    const [ratingsResult, statsResult] = await Promise.all([ratingsQuery, statsQuery]);

    const stats = statsResult.rows[0];

    res.json({
      ratings: ratingsResult.rows,
      average: stats.promedio ? parseFloat(stats.promedio).toFixed(2) : '0.00',
      total: Number(stats.total),
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

module.exports = router;
