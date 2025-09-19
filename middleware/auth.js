
const jwt = require('jsonwebtoken');

// Middleware de autenticación de placeholder.
// En un entorno real, deberías validar el token JWT contra una clave secreta.
module.exports = function (req, res, next) {
  // Obtenemos el token del encabezado de autorización
  const token = req.header('Authorization')?.replace('Bearer ', '');

  // Si no hay token, devolvemos un error
  if (!token) {
    return res.status(401).json({ msg: 'No hay token, autorización denegada' });
  }

  try {
    // En un sistema real, verificaríamos el token así:
    // const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // req.user = decoded.user;
    
    // Para este placeholder, asumimos que el token es válido y contiene el ID de usuario.
    // Por ejemplo, un token falso podría ser "user-1" para el usuario con ID 1.
    const userId = parseInt(token.split('-')[1]);
    if (isNaN(userId)) {
      return res.status(401).json({ msg: 'Token no es válido' });
    }
    req.user = { id: userId };
    
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token no es válido' });
  }
};
