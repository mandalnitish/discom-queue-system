// src/services/socket.js
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
  }

  connect() {
    if (!this.socket) {
      this.socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'], // Add polling as fallback
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      // Socket event listeners
      this.socket.on('connect', () => {
        console.log('Socket connected:', this.socket.id);
      });

      this.socket.on('disconnect', () => {
        console.log('Socket disconnected');
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
      });
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
    }
  }

  // Join specific counter room
  joinCounter(counterId) {
    if (this.socket) {
      this.socket.emit('joinCounter', counterId);
    }
  }

  // Listen to token generated event
  onTokenGenerated(callback) {
    if (this.socket) {
      this.socket.on('tokenGenerated', callback);
      this.listeners.set('tokenGenerated', callback);
    }
  }

  // Listen to token called event
  onTokenCalled(callback) {
    if (this.socket) {
      this.socket.on('tokenCalled', callback);
      this.listeners.set('tokenCalled', callback);
    }
  }

  // Listen to token completed event
  onTokenCompleted(callback) {
    if (this.socket) {
      this.socket.on('tokenCompleted', callback);
      this.listeners.set('tokenCompleted', callback);
    }
  }

  // Listen to token cancelled event
  onTokenCancelled(callback) {
    if (this.socket) {
      this.socket.on('tokenCancelled', callback);
      this.listeners.set('tokenCancelled', callback);
    }
  }

  // Listen to counter updated event
  onCounterUpdated(callback) {
    if (this.socket) {
      this.socket.on('counterUpdated', callback);
      this.listeners.set('counterUpdated', callback);
    }
  }

  // Remove specific event listener
  off(event) {
    if (this.socket && this.listeners.has(event)) {
      const callback = this.listeners.get(event);
      this.socket.off(event, callback);
      this.listeners.delete(event);
    }
  }

  // Remove all listeners
  removeAllListeners() {
    if (this.socket) {
      this.listeners.forEach((callback, event) => {
        this.socket.off(event, callback);
      });
      this.listeners.clear();
    }
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;