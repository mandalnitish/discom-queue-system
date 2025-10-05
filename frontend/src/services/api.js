// src/services/api.js
import axios from 'axios';

// API Base URL from environment variable or default
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor - Add authentication token to requests
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log request in development
    if (process.env.NODE_ENV === 'development') {
      console.log('API Request:', config.method?.toUpperCase(), config.url);
    }
    
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Handle responses and errors globally
api.interceptors.response.use(
  (response) => {
    // Log response in development
    if (process.env.NODE_ENV === 'development') {
      console.log('API Response:', response.config.url, response.status);
    }
    
    return response;
  },
  (error) => {
    // Handle different error scenarios
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      switch (status) {
        case 401:
          // Unauthorized - Clear auth and redirect to login
          console.error('Unauthorized access - Logging out');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('counterId');
          
          // Redirect to login if not already there
          if (window.location.pathname !== '/staff/login') {
            window.location.href = '/staff/login';
          }
          break;
          
        case 403:
          // Forbidden - User doesn't have permission
          console.error('Access forbidden:', data.error);
          break;
          
        case 404:
          // Not found
          console.error('Resource not found:', error.config.url);
          break;
          
        case 500:
          // Server error
          console.error('Server error:', data.error);
          break;
          
        default:
          console.error('API Error:', status, data.error);
      }
    } else if (error.request) {
      // Request was made but no response received
      console.error('Network Error: No response from server');
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// ==================== AUTHENTICATION APIs ====================

export const authAPI = {
  /**
   * Login staff member
   * @param {Object} credentials - {employeeId, password}
   * @returns {Promise} Response with token and user data
   */
  login: async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials);
      
      // Store token and user data
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }
      if (response.data.staff) {
        localStorage.setItem('user', JSON.stringify(response.data.staff));
      }
      
      return response;
    } catch (error) {
      throw error;
    }
  },
  
  /**
   * Register new staff member
   * @param {Object} userData - {employeeId, name, email, password, role}
   * @returns {Promise} Response with success message
   */
  register: async (userData) => {
    return api.post('/auth/register', userData);
  },
  
  /**
   * Logout current user
   */
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('counterId');
  },
  
  /**
   * Get current user from localStorage
   * @returns {Object|null} User object or null
   */
  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  },
  
  /**
   * Check if user is authenticated
   * @returns {Boolean}
   */
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  }
};

// ==================== TOKEN APIs ====================

export const tokenAPI = {
  /**
   * Generate new token for customer
   * @param {Object} tokenData - {customerName, customerPhone, serviceType, priority}
   * @returns {Promise} Response with token details
   */
  generateToken: async (tokenData) => {
    return api.post('/tokens/generate', tokenData);
  },
  
  /**
   * Get token status by ID
   * @param {String} tokenId - Token ID
   * @returns {Promise} Response with token details and position
   */
  getToken: async (tokenId) => {
    return api.get(`/tokens/${tokenId}`);
  },
  
  /**
   * Get all tokens with optional filters
   * @param {Object} filters - {status, counterId, serviceType, date}
   * @returns {Promise} Response with array of tokens
   */
  getAllTokens: async (filters = {}) => {
    return api.get('/tokens', { params: filters });
  },
  
  /**
   * Call next token in queue for a counter
   * @param {Number} counterId - Counter ID
   * @returns {Promise} Response with called token
   */
  callNextToken: async (counterId) => {
    return api.post('/tokens/call-next', { counterId });
  },
  
  /**
   * Complete service for a token
   * @param {String} tokenId - Token ID
   * @param {Object} data - {rating, feedback}
   * @returns {Promise} Response with updated token
   */
  completeToken: async (tokenId, data = {}) => {
    return api.post('/tokens/complete', { tokenId, ...data });
  },
  
  /**
   * Cancel a token
   * @param {String} tokenId - Token ID
   * @returns {Promise} Response with success message
   */
  cancelToken: async (tokenId) => {
    return api.post(`/tokens/cancel/${tokenId}`);
  },
  
  /**
   * Get queue for specific counter
   * @param {Number} counterId - Counter ID
   * @returns {Promise} Response with queue tokens
   */
  getCounterQueue: async (counterId) => {
    return api.get('/tokens', { 
      params: { counterId, status: 'waiting' } 
    });
  }
};

// ==================== COUNTER APIs ====================

export const counterAPI = {
  /**
   * Get all counters
   * @returns {Promise} Response with array of counters
   */
  getAllCounters: async () => {
    return api.get('/counters');
  },
  
  /**
   * Get counter details by ID
   * @param {Number} counterId - Counter ID
   * @returns {Promise} Response with counter details and queue count
   */
  getCounter: async (counterId) => {
    return api.get(`/counters/${counterId}`);
  },
  
  /**
   * Create new counter (Admin only)
   * @param {Object} counterData - {counterId, counterName, serviceType, staffName}
   * @returns {Promise} Response with created counter
   */
  createCounter: async (counterData) => {
    return api.post('/counters', counterData);
  },
  
  /**
   * Update counter status
   * @param {Number} counterId - Counter ID
   * @param {Object} statusData - {status, staffId, staffName}
   * @returns {Promise} Response with updated counter
   */
  updateCounterStatus: async (counterId, statusData) => {
    return api.put(`/counters/${counterId}/status`, statusData);
  },
  
  /**
   * Get active counters
   * @returns {Promise} Response with active counters
   */
  getActiveCounters: async () => {
    const response = await api.get('/counters');
    return {
      ...response,
      data: response.data.filter(c => c.status === 'active')
    };
  }
};

// ==================== STATISTICS APIs ====================

export const statisticsAPI = {
  /**
   * Get dashboard statistics
   * @returns {Promise} Response with dashboard stats
   */
  getDashboardStats: async () => {
    return api.get('/statistics/dashboard');
  },
  
  /**
   * Get historical statistics
   * @param {String} startDate - Start date (YYYY-MM-DD)
   * @param {String} endDate - End date (YYYY-MM-DD)
   * @returns {Promise} Response with historical data
   */
  getHistoricalStats: async (startDate, endDate) => {
    return api.get('/statistics/history', { 
      params: { startDate, endDate } 
    });
  },
  
  /**
   * Get counter performance stats
   * @param {Number} counterId - Counter ID (optional)
   * @returns {Promise} Response with performance data
   */
  getCounterPerformance: async (counterId = null) => {
    const params = counterId ? { counterId } : {};
    return api.get('/statistics/counter-performance', { params });
  },
  
  /**
   * Get service-wise statistics
   * @returns {Promise} Response with service-wise stats
   */
  getServiceStats: async () => {
    return api.get('/statistics/service-wise');
  }
};

// ==================== UTILITY FUNCTIONS ====================

/**
 * Set authentication token
 * @param {String} token - JWT token
 */
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }
};

/**
 * Get authentication token from localStorage
 * @returns {String|null} Token or null
 */
export const getAuthToken = () => {
  return localStorage.getItem('token');
};

/**
 * Clear all authentication data
 */
export const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('counterId');
  delete api.defaults.headers.common['Authorization'];
};

/**
 * Handle API errors uniformly
 * @param {Error} error - Axios error object
 * @returns {String} Error message
 */
export const getErrorMessage = (error) => {
  if (error.response) {
    return error.response.data?.error || error.response.data?.message || 'An error occurred';
  } else if (error.request) {
    return 'Network error. Please check your internet connection.';
  } else {
    return error.message || 'An unexpected error occurred';
  }
};

/**
 * Download file from response
 * @param {Object} response - Axios response
 * @param {String} filename - File name
 */
export const downloadFile = (response, filename) => {
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// Export axios instance as default
export default api;