

// ==================== CustomerPortal.js ====================
// src/pages/CustomerPortal.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tokenAPI, statisticsAPI } from '../services/api';
import socketService from '../services/socket';
import toast from 'react-hot-toast';
import { ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';

function CustomerPortal() {
  const navigate = useNavigate();
  const [selectedService, setSelectedService] = useState(null);
  const [stats, setStats] = useState({
    totalTokensToday: 0,
    tokensServed: 0,
    tokensWaiting: 0,
    avgWaitTime: 0,
    customerSatisfaction: 0
  });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: ''
  });
  const [formErrors, setFormErrors] = useState({});

  const services = [
    { 
      name: 'New Connection', 
      icon: '⚡', 
      time: '~15 min', 
      description: 'Apply for new electricity connection',
      color: 'blue'
    },
    { 
      name: 'Bill Payment', 
      icon: '💳', 
      time: '~10 min', 
      description: 'Pay your electricity bill',
      color: 'green'
    },
    { 
      name: 'Technical Issues', 
      icon: '🔧', 
      time: '~20 min', 
      description: 'Report power outages or meter problems',
      color: 'orange'
    },
    { 
      name: 'Documentation', 
      icon: '📄', 
      time: '~12 min', 
      description: 'Get certificates and NOC requests',
      color: 'purple'
    },
  ];

  useEffect(() => {
    fetchStats();

    // Listen to socket events
    socketService.onTokenGenerated(() => {
      fetchStats();
    });

    // Auto-refresh stats every 30 seconds
    const interval = setInterval(() => {
      fetchStats(true);
    }, 30000);

    return () => {
      clearInterval(interval);
      socketService.off('tokenGenerated');
    };
  }, []);

  const fetchStats = async (silent = false) => {
    if (!silent) setRefreshing(true);
    
    try {
      const response = await statisticsAPI.getDashboardStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      if (!silent) {
        toast.error('Failed to load statistics');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.customerName.trim()) {
      errors.customerName = 'Name is required';
    } else if (formData.customerName.trim().length < 3) {
      errors.customerName = 'Name must be at least 3 characters';
    }

    if (!formData.customerPhone.trim()) {
      errors.customerPhone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.customerPhone)) {
      errors.customerPhone = 'Please enter a valid 10-digit phone number';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleGenerateToken = async () => {
    // Validation
    if (!selectedService) {
      toast.error('Please select a service');
      return;
    }

    if (!validateForm()) {
      toast.error('Please fill all required fields correctly');
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Generating your token...');

    try {
      const response = await tokenAPI.generateToken({
        serviceType: selectedService,
        customerName: formData.customerName.trim(),
        customerPhone: formData.customerPhone.trim()
      });

      toast.dismiss(loadingToast);
      toast.success('Token generated successfully! 🎫');
      
      // Navigate to token status page
      setTimeout(() => {
        navigate(`/token/${response.data.token.tokenId}`);
      }, 500);
      
    } catch (error) {
      toast.dismiss(loadingToast);
      const errorMsg = error.response?.data?.error || 'Failed to generate token';
      toast.error(errorMsg);
      console.error('Token generation error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 10);
    setFormData({...formData, customerPhone: value});
    if (formErrors.customerPhone) {
      setFormErrors({...formErrors, customerPhone: ''});
    }
  };

  const handleNameChange = (e) => {
    setFormData({...formData, customerName: e.target.value});
    if (formErrors.customerName) {
      setFormErrors({...formErrors, customerName: ''});
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl p-6 mb-6 shadow-xl">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold mb-2">Customer Portal</h1>
              <p className="text-green-100">Select your service to get started</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => fetchStats()}
                disabled={refreshing}
                className="bg-white/20 hover:bg-white/30 p-3 rounded-lg transition disabled:opacity-50"
                title="Refresh"
              >
                <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
              </button>
              <button 
                onClick={() => navigate('/')}
                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition flex items-center gap-2"
              >
                <ArrowLeft size={20} />
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Current Queue Status */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-lg hover:shadow-xl transition">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-gray-600">In Queue</div>
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
            </div>
            <div className="text-4xl font-bold text-orange-600">{stats.tokensWaiting}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-lg hover:shadow-xl transition">
            <div className="text-sm text-gray-600 mb-2">Served Today</div>
            <div className="text-4xl font-bold text-green-600">{stats.tokensServed}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-lg hover:shadow-xl transition">
            <div className="text-sm text-gray-600 mb-2">Avg Wait (min)</div>
            <div className="text-4xl font-bold text-blue-600">
              {stats.avgWaitTime ? stats.avgWaitTime.toFixed(1) : '0'}
            </div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-lg hover:shadow-xl transition">
            <div className="text-sm text-gray-600 mb-2">Satisfaction</div>
            <div className="text-4xl font-bold text-purple-600">{stats.customerSatisfaction}%</div>
          </div>
        </div>

        {/* Service Selection */}
        <div className="bg-white rounded-2xl p-6 shadow-xl mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            🎯 Select Your Service
          </h2>
          
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {services.map(service => (
              <div
                key={service.name}
                onClick={() => setSelectedService(service.name)}
                className={`border-2 rounded-xl p-5 cursor-pointer transition-all transform hover:scale-102 ${
                  selectedService === service.name
                    ? 'border-green-500 bg-green-50 shadow-lg'
                    : 'border-gray-200 hover:border-green-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="text-5xl">{service.icon}</div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-gray-800 text-lg">{service.name}</h3>
                      <span className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full font-semibold">
                        {service.time}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{service.description}</p>
                  </div>
                  {selectedService === service.name && (
                    <div className="text-green-500 text-2xl">✓</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Customer Details Form */}
          {selectedService && (
            <div className="border-t-2 pt-6 mt-6">
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                📝 Your Details
              </h3>
              
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={handleNameChange}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition ${
                      formErrors.customerName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-gray-200 focus:border-green-500'
                    }`}
                    placeholder="Enter your full name"
                    disabled={loading}
                  />
                  {formErrors.customerName && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle size={12} />
                      {formErrors.customerName}
                    </p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.customerPhone}
                    onChange={handlePhoneChange}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition ${
                      formErrors.customerPhone
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-gray-200 focus:border-green-500'
                    }`}
                    placeholder="Enter 10-digit mobile number"
                    maxLength="10"
                    disabled={loading}
                  />
                  {formErrors.customerPhone && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle size={12} />
                      {formErrors.customerPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-yellow-400 p-5 rounded-lg mb-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800 mb-1">
                      Selected Service: <span className="text-green-600">{selectedService}</span>
                    </p>
                    <p className="text-sm text-gray-600">
                      You will receive SMS notification when your turn approaches
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={handleGenerateToken}
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-4 rounded-xl font-bold text-lg hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Generating Token...
                  </>
                ) : (
                  <>
                    🎫 Generate My Token
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Information Panel */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-blue-50 border-l-4 border-blue-400 p-5 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
              ℹ️ Important Information
            </h3>
            <ul className="text-sm text-blue-800 space-y-2">
              <li>• You will receive SMS notification when your turn approaches</li>
              <li>• Please arrive at least 5 minutes before your estimated time</li>
              <li>• Keep your token number ready for verification</li>
              <li>• Tokens are valid only for today's date</li>
            </ul>
          </div>
          
          <div className="bg-green-50 border-l-4 border-green-400 p-5 rounded-lg">
            <h3 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
              ✅ How It Works
            </h3>
            <ul className="text-sm text-green-800 space-y-2">
              <li>1. Select your required service type</li>
              <li>2. Enter your name and phone number</li>
              <li>3. Generate and save your token number</li>
              <li>4. Track your position in real-time</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CustomerPortal;