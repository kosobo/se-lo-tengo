
const multer = require('multer');
const path = require('path');

// Configuración de almacenamiento para multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Define la carpeta de destino basada en el campo del formulario (avatar o cv)
    const uploadPath = file.fieldname === 'avatar' ? 'public/uploads/avatars/' : 'public/uploads/cvs/';
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Genera un nombre de archivo único para evitar colisiones
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Filtro de archivos para validar el tipo de archivo
const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'avatar') {
    // Aceptar solo imágenes para el avatar
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
      cb(null, true);
    } else {
      cb(new Error('Formato de imagen no válido. Solo se permite JPG y PNG.'), false);
    }
  } else if (file.fieldname === 'cv') {
    // Aceptar solo PDFs para el CV
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Formato de CV no válido. Solo se permite PDF.'), false);
    }
  } else {
    cb(new Error('Campo de archivo no reconocido.'), false);
  }
};

// Middleware de subida
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 5 // Límite de 5MB por archivo
  },
  fileFilter: fileFilter
});

module.exports = upload;
