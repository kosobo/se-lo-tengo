
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const pool = require('./db'); // Importar el pool de la base de datos

// --- Inicialización del Servidor ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // En producción, deberías restringir esto a tu dominio del frontend
    methods: ["GET", "POST"]
  }
});

// --- Middlewares ---
app.use(cors()); // Habilita Cross-Origin Resource Sharing
app.use(express.json()); // Permite al servidor aceptar y parsear JSON

// --- Rutas de la API ---
app.get('/', (req, res) => {
  res.send('<h1>¡El servidor de Laborum está funcionando!</h1><p>¡Bienvenido a la API!</p>');
});

// Importar y usar las rutas de la aplicación
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/conversations', require('./routes/conversations'));
app.use('/api/ratings', require('./routes/ratings'));
app.use('/api/history', require('./routes/history'));

// --- Lógica de Socket.IO para el Chat ---
io.on('connection', (socket) => {
  console.log(`Usuario conectado: ${socket.id}`);

  // Unirse a una sala de conversación
  socket.on('join_conversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`Usuario ${socket.id} se unió a la conversación ${conversationId}`);
  });

  // Escuchar, guardar y retransmitir mensajes
  socket.on('send_message', async (messageData) => {
    try {
      // Guardar el mensaje en la base de datos
      const { conversationId, senderId, content } = messageData;
      const query = `
        INSERT INTO messages (conversation_id, sender_id, content)
        VALUES ($1, $2, $3)
        RETURNING *;
      `;
      const values = [conversationId, senderId, content];
      const result = await pool.query(query, values);

      console.log('Mensaje guardado en la BD:', result.rows[0]);
      
      // Retransmitir el mensaje (desde la BD) a todos en la sala de conversación
      io.to(messageData.conversationId).emit('receive_message', result.rows[0]);

    } catch (error) {
      console.error('Error al guardar el mensaje:', error);
      // Opcional: notificar al emisor del error
      socket.emit('message_send_error', { message: 'No se pudo enviar tu mensaje.' });
    }
  });

  // Manejar desconexión
  socket.on('disconnect', () => {
    console.log(`Usuario desconectado: ${socket.id}`);
  });
});

// --- Iniciar el Servidor ---
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Servidor escuchando en el puerto ${PORT}`));
