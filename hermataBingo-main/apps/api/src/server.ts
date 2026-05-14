import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { authRouter } from './routes/auth.js';
import { gamesRouter } from './routes/games.js';
import { codesRouter } from './routes/codes.js';
import { usersRouter } from './routes/users.js';
import { auditRouter } from './routes/audit.js';
import { verifyAccessToken } from './lib/auth.js';

const app = express();
const httpServer = createServer(app);

const io = new SocketServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "blob:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "blob:"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://fonts.googleapis.com", "data:"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "ws:", "wss:", (process.env.CORS_ORIGIN || 'http://localhost:5173'), "http://178.238.235.191:*", "https://178.238.235.191:*"],
    },
  },
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());
app.use(pinoHttp());

app.use('/auth', authRouter);
app.use('/games', gamesRouter);
app.use('/codes', codesRouter);
app.use('/users', usersRouter);
app.use('/audit', auditRouter);

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

io.use((socket: any, next: (err?: Error) => void) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication required'));
  }

  try {
    const user = verifyAccessToken(token);
    (socket as any).user = user;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket: any) => {
  const user = (socket as any).user;
  console.log(`User connected: ${user.username} (${socket.id})`);

  socket.on('join:game', (gameId: string) => {
    socket.join(`game:${gameId}`);
    console.log(`User ${user.username} joined game:${gameId}`);
  });

  socket.on('leave:game', (gameId: string) => {
    socket.leave(`game:${gameId}`);
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${user.username}`);
  });
});

export function broadcastDraw(gameId: string, number: number, roundId: string) {
  io.to(`game:${gameId}`).emit('draw:number', { number, roundId });
}

export function broadcastGameState(gameId: string, state: string) {
  io.to(`game:${gameId}`).emit('game:state', { state });
}

export function broadcastWinner(gameId: string, roundId: string, winningNumbers: number[]) {
  io.to(`game:${gameId}`).emit('round:end', { roundId, winningNumbers });
}

httpServer.listen(PORT, () => {
  console.log(`API Server running on port ${PORT}`);
});

// Global error handler - must be last
app.use((err: any, _req: Request, res: Response, _next: any) => {
  const statusCode = err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  // Log the error
  console.error(`[Error] ${statusCode} - ${message}`, {
    stack: err.stack,
    details: err.details || null
  });

  res.status(statusCode).json({
    error: message,
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

export { io };