
const express = require('express');
const router = express.Router();
const db = require('../db');
const upload = require('../middleware/upload-config'); // Importamos nuestra config de multer
const authMiddleware = require('../middleware/auth'); // Middleware para proteger rutas

// @route   POST /api/profile/upload-avatar
// @desc    Sube o actualiza la foto de perfil del usuario
// @access  Private
router.post('/upload-avatar', [authMiddleware, upload.single('avatar')], async (req, res) => {
  // `authMiddleware` añade el objeto `user` a `req`
  // `upload.single('avatar')` procesa un solo archivo del campo 'avatar'

  if (!req.file) {
    return res.status(400).json({ msg: 'No se ha subido ningún archivo.' });
  }

  try {
    // La ruta del archivo para guardar en la BD
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    // Actualizamos la tabla de perfiles
    // Usamos una subconsulta para obtener el ID del perfil basado en el usuario_id
    const result = await db.query(
      'UPDATE perfiles SET foto_perfil_url = $1 WHERE usuario_id = $2 RETURNING foto_perfil_url',
      [avatarUrl, req.user.id] // req.user.id viene del token JWT decodificado
    );

    if (result.rows.length === 0) {
      // Esto puede pasar si el usuario no tiene un perfil creado aún.
      // Podríamos optar por crear uno aquí.
      await db.query(
        'INSERT INTO perfiles (usuario_id, foto_perfil_url) VALUES ($1, $2)',
        [req.user.id, avatarUrl]
      );
    }

    res.json({ 
      msg: 'Foto de perfil actualizada con éxito', 
      avatarUrl: avatarUrl 
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del servidor');
  }
});

module.exports = router;

