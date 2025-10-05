// src/App.js
import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import socketService from './services/socket';

// Import Pages
import HomePage from './pages/HomePage';
import CustomerPortal from './pages/CustomerPortal';
import TokenStatus from './pages/TokenStatus';
import StaffLogin from './pages/StaffLogin';
import StaffDashboard from './pages/StaffDashboard';
import AdminDashboard from './pages/AdminDashboard';

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  if (!token) {
    return <Navigate to="/staff/login" replace />;
  }

  if (requiredRole && userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user.role !== requiredRole) {
        return <Navigate to="/" replace />;
      }
    } catch (error) {
      console.error('Error parsing user data:', error);
      return <Navigate to="/staff/login" replace />;
    }
  }

  return children;
};

// 404 Not Found Component
const NotFound = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 shadow-xl max-w-md w-full text-center">
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">404</h1>
        <p className="text-gray-600 mb-6">Page not found</p>
        <a
          href="/"
          className="inline-block bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition"
        >
          Go to Home
        </a>
      </div>
    </div>
  );
};

function App() {
  useEffect(() => {
    // Connect socket on app load
    const socket = socketService.connect();

    // Socket connection event listeners
    socket.on('connect', () => {
      console.log('Socket connected successfully');
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    // Cleanup on unmount
    return () => {
      socketService.disconnect();
    };
  }, []);

  return (
    <Router>
      <div className="App min-h-screen">
        {/* Toast Notifications */}
        <Toaster 
          position="top-right"
          reverseOrder={false}
          gutter={8}
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
              borderRadius: '10px',
              padding: '16px',
              fontSize: '14px',
              maxWidth: '500px',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#4ade80',
                secondary: '#fff',
              },
              style: {
                background: '#22c55e',
                color: '#fff',
              },
            },
            error: {
              duration: 4000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
              style: {
                background: '#ef4444',
                color: '#fff',
              },
            },
            loading: {
              iconTheme: {
                primary: '#3b82f6',
                secondary: '#fff',
              },
            },
          }}
        />

        <Routes>
          {/* ========== PUBLIC ROUTES ========== */}
          
          {/* Home Page */}
          <Route path="/" element={<HomePage />} />
          
          {/* Customer Routes */}
          <Route path="/customer" element={<CustomerPortal />} />
          <Route path="/token/:tokenId" element={<TokenStatus />} />
          
          {/* Staff Login */}
          <Route path="/staff/login" element={<StaffLogin />} />
          
          {/* ========== PROTECTED STAFF ROUTES ========== */}
          
          <Route 
            path="/staff/dashboard" 
            element={
              <ProtectedRoute requiredRole="staff">
                <StaffDashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* ========== PROTECTED ADMIN ROUTES ========== */}
          
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* Admin can also access staff dashboard */}
          <Route 
            path="/admin/staff-view" 
            element={
              <ProtectedRoute requiredRole="admin">
                <StaffDashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* ========== 404 NOT FOUND ========== */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;