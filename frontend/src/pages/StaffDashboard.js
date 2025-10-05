// src/pages/StaffDashboard.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tokenAPI, counterAPI, statisticsAPI, authAPI } from '../services/api';
import socketService from '../services/socket';
import toast from 'react-hot-toast';
import { LogOut, RefreshCw, Phone, Star } from 'lucide-react';

function StaffDashboard() {
  const navigate = useNavigate();
  const [counter, setCounter] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [currentToken, setCurrentToken] = useState(null);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');

  const counterId = localStorage.getItem('counterId');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    if (!counterId) {
      toast.error('No counter assigned');
      navigate('/staff/login');
      return;
    }

    fetchCounterData();
    fetchTokens();
    fetchStats();

    // Join counter room for real-time updates
    socketService.joinCounter(counterId);

    // Listen to socket events
    socketService.onTokenGenerated(() => {
      fetchTokens();
      fetchStats();
    });

    socketService.onTokenCalled(() => {
      fetchTokens();
      fetchCounterData();
    });

    socketService.onTokenCompleted(() => {
      fetchTokens();
      fetchStats();
      fetchCounterData();
    });

    return () => {
      socketService.off('tokenGenerated');
      socketService.off('tokenCalled');
      socketService.off('tokenCompleted');
    };
  }, [counterId]);

  const fetchCounterData = async () => {
    try {
      const response = await counterAPI.getCounter(counterId);
      setCounter(response.data);
      
      // Get current serving token
      if (response.data.currentToken) {
        const tokenResponse = await tokenAPI.getToken(response.data.currentToken);
        setCurrentToken(tokenResponse.data);
      } else {
        setCurrentToken(null);
      }
    } catch (error) {
      console.error('Error fetching counter:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTokens = async () => {
    try {
      const response = await tokenAPI.getAllTokens({ 
        counterId, 
        status: 'waiting' 
      });
      setTokens(response.data);
    } catch (error) {
      console.error('Error fetching tokens:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await statisticsAPI.getDashboardStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleCallNext = async () => {
    if (currentToken) {
      toast.error('Please complete current service first');
      return;
    }

    try {
      const response = await tokenAPI.callNextToken(counterId);
      setCurrentToken(response.data.token);
      toast.success(`Token ${response.data.token.tokenId} called!`);
      fetchTokens();
      fetchCounterData();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to call next token');
    }
  };

  const handleCompleteService = async () => {
    if (!currentToken) return;

    try {
      await tokenAPI.completeToken(currentToken.tokenId, {
        rating,
        feedback
      });
      
      toast.success('Service completed successfully!');
      setCurrentToken(null);
      setRating(5);
      setFeedback('');
      fetchTokens();
      fetchStats();
      fetchCounterData();
    } catch (error) {
      toast.error('Failed to complete service');
    }
  };

  const handleLogout = async () => {
    try {
      // Update counter status
      await counterAPI.updateCounterStatus(counterId, {
        status: 'offline'
      });

      authAPI.logout();
      toast.success('Logged out successfully');
      navigate('/staff/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleBreak = async () => {
    try {
      const newStatus = counter.status === 'break' ? 'active' : 'break';
      await counterAPI.updateCounterStatus(counterId, {
        status: newStatus,
        staffId: user.employeeId,
        staffName: user.name
      });
      
      setCounter({...counter, status: newStatus});
      toast.success(newStatus === 'break' ? 'Break started' : 'Back to active');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-2xl p-6 mb-6 shadow-xl">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold">{counter?.counterName} Dashboard</h1>
              <p className="text-orange-100">{user.name} • {counter?.serviceType}</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={handleBreak}
                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition"
              >
                {counter?.status === 'break' ? '▶️ Resume' : '☕ Break'}
              </button>
              <button 
                onClick={handleLogout}
                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition flex items-center gap-2"
              >
                <LogOut size={20} />
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-lg">
            <div className="text-3xl font-bold text-green-600">
              {counter?.tokensServedToday || 0}
            </div>
            <div className="text-sm text-gray-600">Served Today</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-lg">
            <div className="text-3xl font-bold text-orange-600">{tokens.length}</div>
            <div className="text-sm text-gray-600">In Your Queue</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-lg">
            <div className="text-3xl font-bold text-blue-600">
              {counter?.avgServiceTime?.toFixed(1) || 0}
            </div>
            <div className="text-sm text-gray-600">Avg Time (min)</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-lg">
            <div className="text-3xl font-bold text-purple-600">
              {stats.customerSatisfaction || 0}%
            </div>
            <div className="text-sm text-gray-600">Satisfaction</div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Current Customer */}
          <div className="bg-white rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-800 mb-4">👤 Current Customer</h2>
            
            {currentToken ? (
              <div>
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-8 text-center mb-4 border-4 border-dashed border-orange-300">
                  <div className="text-sm text-gray-600 mb-2">SERVING TOKEN</div>
                  <div className="text-6xl font-bold text-orange-600 mb-4">
                    {currentToken.tokenId}
                  </div>
                  <div className="text-gray-700 font-semibold">{currentToken.serviceType}</div>
                </div>

                {currentToken.customerName && (
                  <div className="bg-gray-50 p-4 rounded-lg mb-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs text-gray-600">Customer Name</div>
                        <div className="font-semibold text-gray-800">
                          {currentToken.customerName}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 flex items-center gap-1">
                          <Phone size={12} />
                          Phone
                        </div>
                        <div className="font-semibold text-gray-800">
                          {currentToken.customerPhone}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Rating */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Service Rating
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        onClick={() => setRating(value)}
                        className={`text-3xl transition ${
                          value <= rating ? 'text-yellow-400' : 'text-gray-300'
                        }`}
                      >
                        <Star fill={value <= rating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Feedback */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Feedback (Optional)
                  </label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-orange-500 focus:outline-none"
                    rows="2"
                    placeholder="Any additional notes..."
                  />
                </div>

                <button
                  onClick={handleCompleteService}
                  className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition"
                >
                  ✅ Complete Service
                </button>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">😊</div>
                <p className="text-gray-500 mb-4">No customer being served</p>
                <button
                  onClick={handleCallNext}
                  disabled={tokens.length === 0 || counter?.status === 'break'}
                  className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  📢 Call Next Customer
                </button>
              </div>
            )}
          </div>

          {/* Queue */}
          <div className="bg-white rounded-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">📋 Queue</h2>
              <button
                onClick={fetchTokens}
                className="text-gray-600 hover:text-gray-800 transition"
              >
                <RefreshCw size={20} />
              </button>
            </div>
            
            {tokens.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {tokens.map((token, index) => (
                  <div 
                    key={token._id} 
                    className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                  >
                    <div>
                      <div className="font-bold text-gray-800">{token.tokenId}</div>
                      <div className="text-sm text-gray-600">{token.serviceType}</div>
                      {token.customerName && (
                        <div className="text-xs text-gray-500">{token.customerName}</div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-500">Position</div>
                      <div className="text-orange-600 font-semibold">#{index + 1}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">🎉</div>
                <p className="text-gray-500">Queue is empty</p>
              </div>
            )}

            {tokens.length > 0 && !currentToken && counter?.status !== 'break' && (
              <button
                onClick={handleCallNext}
                className="w-full mt-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition"
              >
                📢 Call Next Token
              </button>
            )}
          </div>
        </div>

        {/* Break Status */}
        {counter?.status === 'break' && (
          <div className="mt-6 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
            <p className="font-semibold text-yellow-800">
              ☕ You are on break. New tokens won't be assigned to your counter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default StaffDashboard;