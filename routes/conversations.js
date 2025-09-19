
const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

// @route   POST /api/conversations
// @desc    Iniciar una nueva conversación o encontrar una existente
// @access  Private
router.post('/', authMiddleware, async (req, res) => {
  const { receptorId } = req.body;
  const emisorId = req.user.id;

  try {
    // Buscar si ya existe una conversación entre los dos usuarios
    const existingConv = await db.query(
      `SELECT c.id FROM conversaciones c
       JOIN participantes_conversacion pc1 ON c.id = pc1.conversacion_id
       JOIN participantes_conversacion pc2 ON c.id = pc2.conversacion_id
       WHERE pc1.usuario_id = $1 AND pc2.usuario_id = $2`,
      [emisorId, receptorId]
    );

    if (existingConv.rows.length > 0) {
      return res.json(existingConv.rows[0]);
    }

    // Si no existe, crear una nueva
    const newConv = await db.query('INSERT INTO conversaciones DEFAULT VALUES RETURNING id');
    const conversationId = newConv.rows[0].id;

    await db.query('INSERT INTO participantes_conversacion (conversacion_id, usuario_id) VALUES ($1, $2), ($1, $3)', [conversationId, emisorId, receptorId]);

    res.status(201).json({ id: conversationId });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

// @route   GET /api/conversations/:id/messages
// @desc    Obtener todos los mensajes de una conversación
// @access  Private
router.get('/:id/messages', authMiddleware, async (req, res) => {
  try {
    const messages = await db.query('SELECT * FROM mensajes WHERE conversacion_id = $1 ORDER BY fecha_envio ASC', [req.params.id]);
    res.json(messages.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

module.exports = router;
