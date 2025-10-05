// src/pages/StaffLogin.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, counterAPI } from '../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, LogIn, Eye, EyeOff, AlertCircle } from 'lucide-react';

function StaffLogin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    employeeId: '',
    password: '',
    counterId: ''
  });
  const [loading, setLoading] = useState(false);
  const [counters, setCounters] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (authAPI.isAuthenticated()) {
      const user = authAPI.getCurrentUser();
      if (user?.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/staff/dashboard');
      }
      return;
    }

    fetchCounters();
  }, [navigate]);

  const fetchCounters = async () => {
    try {
      const response = await counterAPI.getAllCounters();
      setCounters(response.data);
    } catch (error) {
      console.error('Error fetching counters:', error);
      toast.error('Failed to load counters');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.employeeId.trim()) {
      newErrors.employeeId = 'Employee ID is required';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!formData.counterId) {
      newErrors.counterId = 'Please select a counter';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Logging in...');

    try {
      const response = await authAPI.login({
        employeeId: formData.employeeId,
        password: formData.password
      });

      localStorage.setItem('counterId', formData.counterId);

      await counterAPI.updateCounterStatus(formData.counterId, {
        status: 'active',
        staffId: response.data.staff.employeeId,
        staffName: response.data.staff.name
      });

      toast.dismiss(loadingToast);
      toast.success(`Welcome, ${response.data.staff.name}! 👋`);
      
      setTimeout(() => {
        if (response.data.staff.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/staff/dashboard');
        }
      }, 500);

    } catch (error) {
      toast.dismiss(loadingToast);
      const errorMsg = error.response?.data?.error || 'Login failed. Please check your credentials.';
      toast.error(errorMsg);
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-8">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-3xl font-bold">Staff Login</h2>
                <p className="text-orange-100 mt-2">Access your counter dashboard</p>
              </div>
              <button 
                onClick={() => navigate('/')}
                className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition"
                title="Back to Home"
              >
                <ArrowLeft size={24} />
              </button>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-8">
            {/* Employee ID */}
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Employee ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.employeeId}
                onChange={(e) => handleInputChange('employeeId', e.target.value)}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition ${
                  errors.employeeId
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-gray-200 focus:border-orange-500'
                }`}
                placeholder="Enter your employee ID"
                disabled={loading}
                autoComplete="username"
              />
              {errors.employeeId && (
                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.employeeId}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition pr-12 ${
                    errors.password
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-gray-200 focus:border-orange-500'
                  }`}
                  placeholder="Enter your password"
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Counter Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Counter <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.counterId}
                onChange={(e) => handleInputChange('counterId', e.target.value)}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition appearance-none cursor-pointer ${
                  errors.counterId
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-gray-200 focus:border-orange-500'
                }`}
                disabled={loading}
              >
                <option value="">Choose your counter</option>
                {counters.map(counter => (
                  <option key={counter.counterId} value={counter.counterId}>
                    {counter.counterName} - {counter.serviceType} 
                    {counter.status === 'active' ? ' (Currently Active)' : ''}
                  </option>
                ))}
              </select>
              {errors.counterId && (
                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.counterId}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-lg transition mb-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Logging in...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Login & Start Service
                </>
              )}
            </button>

            {/* Back to Home Button */}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full border-2 border-gray-300 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-50 transition"
              disabled={loading}
            >
              Back to Home
            </button>
          </form>
        </div>

        {/* Help Section */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            New staff member?{' '}
            <button 
              onClick={() => toast.info('Please contact your administrator for registration', {
                duration: 4000
              })}
              className="text-orange-600 font-semibold hover:underline"
            >
              Contact Admin
            </button>
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Need help? Call: +91 9904940032
          </p>
        </div>

        {/* Security Notice */}
        <div className="mt-4 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
          <p className="text-xs text-yellow-800">
            🔒 <strong>Security Notice:</strong> Never share your login credentials. 
            Always log out when you're done.
          </p>
        </div>
      </div>
    </div>
  );
}

export default StaffLogin;
