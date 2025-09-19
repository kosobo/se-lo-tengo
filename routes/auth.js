
const express = require('express');
const router = express.Router();
const db = require('../db');
const { body, validationResult } = require('express-validator');

// @route   POST /api/auth/register
// @desc    Registrar un nuevo usuario (placeholder)
// @access  Public
router.post(
  '/register',
  [
    body('nombre', 'El nombre es requerido').not().isEmpty(),
    body('email', 'Por favor, incluye un email válido').isEmail(),
    body('password', 'La contraseña debe tener 6 o más caracteres').isLength({ min: 6 }),
    body('rol_id', 'El rol es requerido').isInt(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { nombre, email, password, rol_id } = req.body;

    try {
      // Aquí iría la lógica para hashear la contraseña antes de guardarla
      // const salt = await bcrypt.genSalt(10);
      // const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = await db.query(
        'INSERT INTO usuarios (nombre, email, password_hash, rol_id) VALUES ($1, $2, $3, $4) RETURNING id, nombre, email, rol_id',
        [nombre, email, password, rol_id] // Guardamos la contraseña como texto plano para este placeholder
      );
      
      // En un sistema real, generaríamos un JWT aquí
      const token = `user-${newUser.rows[0].id}`;

      res.status(201).json({ token });
    } catch (err) {
      console.error(err.message);
      if (err.code === '23505') { // Error de violación de unicidad (email ya existe)
        return res.status(400).json({ msg: 'El usuario con ese email ya existe.' });
      }
      res.status(500).send('Error del servidor');
    }
  }
);

// @route   POST /api/auth/login
// @desc    Iniciar sesión y obtener token (placeholder)
// @access  Public
router.post(
    '/login',
    [
        body('email', 'Por favor, incluye un email válido').isEmail(),
        body('password', 'La contraseña es requerida').exists(),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        try {
            const userQuery = await db.query('SELECT * FROM usuarios WHERE email = $1', [email]);
            const user = userQuery.rows[0];

            if (!user) {
                return res.status(400).json({ msg: 'Credenciales inválidas' });
            }
            
            // En un sistema real, compararíamos la contraseña hasheada
            // const isMatch = await bcrypt.compare(password, user.password_hash);
            const isMatch = password === user.password_hash; // Comparación directa para el placeholder

            if (!isMatch) {
                return res.status(400).json({ msg: 'Credenciales inválidas' });
            }

            const token = `user-${user.id}`;

            res.json({ token });
        } catch (err) {
            console.error(err.message);
            res.status(500).send('Error del servidor');
        }
    }
);

module.exports = router;
