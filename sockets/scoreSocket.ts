import { Server as SocketIOServer } from 'socket.io';

let ioInstance: SocketIOServer | null = null;

/**
 * Initializes socket.io instance on top of basic node server
 */
export const initSocketIO = (server: any) => {
  ioInstance = new SocketIOServer(server, {
    cors: {
      origin: '*', // Fallback for various preview sandboxes
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  ioInstance.on('connection', (socket) => {
    console.log(`Socket.IO client connected: ${socket.id}`);
    
    socket.on('disconnect', () => {
      console.log(`Socket.IO client disconnected: ${socket.id}`);
    });
  });

  console.log('Socket.IO: Engine initialized successfully and listening.');
  return ioInstance;
};

/**
 * Broadcast live score alterations immediately
 */
export const notifyScoreUpdate = (
  matchId: string,
  homeScore: number | null,
  awayScore: number | null,
  minute: number,
  status: string
) => {
  if (ioInstance) {
    ioInstance.emit('scoreUpdate', { matchId, homeScore, awayScore, minute, status });
    console.log(`WebSocket Broadcast [scoreUpdate]: Match ${matchId} -> ${homeScore}:${awayScore} (${minute}')`);
  }
};

/**
 * Broadcast match state shifts in real-time
 */
export const notifyMatchStatusChange = (matchId: string, status: any) => {
  if (ioInstance) {
    ioInstance.emit('matchStatusChange', { matchId, status });
    console.log(`WebSocket Broadcast [matchStatusChange]: Match ${matchId} -> Status is now ${status}`);
  }
};

/**
 * Broadcast instant notify notifications when dynamic news published
 */
export const notifyNewArticle = (slug: string, title: string, category: string) => {
  if (ioInstance) {
    ioInstance.emit('newArticle', { slug, title, category });
    console.log(`WebSocket Broadcast [newArticle]: Article "${title}" posted.`);
  }
};
export { ioInstance };
