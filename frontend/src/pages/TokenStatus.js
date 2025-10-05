// src/pages/TokenStatus.js
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tokenAPI } from '../services/api';
import socketService from '../services/socket';
import toast from 'react-hot-toast';
import { ArrowLeft, Bell, RefreshCw, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react'; // Fixed import

function TokenStatus() {
  const { tokenId } = useParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchTokenStatus();

    // Listen to socket events for this token
    socketService.onTokenCalled((data) => {
      if (data.tokenId === tokenId) {
        setToken(data);
        toast.success('Your turn is coming! Please move to the counter.', {
          duration: 6000,
          icon: '🔔'
        });
      }
    });

    socketService.onTokenCompleted((data) => {
      if (data.tokenId === tokenId) {
        setToken(data);
        toast.success('Service completed! Thank you.');
      }
    });

    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchTokenStatus(true);
    }, 30000);

    return () => {
      clearInterval(interval);
      socketService.off('tokenCalled');
      socketService.off('tokenCompleted');
    };
  }, [tokenId]);

  const fetchTokenStatus = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const response = await tokenAPI.getToken(tokenId);
      setToken(response.data);
    } catch (error) {
      toast.error('Failed to fetch token status');
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCancelToken = async () => {
    if (!window.confirm('Are you sure you want to cancel this token?')) {
      return;
    }

    try {
      await tokenAPI.cancelToken(tokenId);
      toast.success('Token cancelled successfully');
      setTimeout(() => navigate('/customer'), 2000);
    } catch (error) {
      toast.error('Failed to cancel token');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading token status...</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
        <div className="bg-white rounded-2xl p-8 shadow-xl max-w-md w-full text-center">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Token Not Found</h2>
          <p className="text-gray-600 mb-6">
            The token {tokenId} could not be found or has expired.
          </p>
          <button
            onClick={() => navigate('/customer')}
            className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition"
          >
            Generate New Token
          </button>
        </div>
      </div>
    );
  }

  const getStatusColor = () => {
    switch (token.status) {
      case 'waiting': return 'bg-orange-100 text-orange-700';
      case 'serving': return 'bg-green-100 text-green-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusText = () => {
    switch (token.status) {
      case 'waiting': return '⏳ Waiting in Queue';
      case 'serving': return '✅ Now Serving';
      case 'completed': return '✔️ Service Completed';
      case 'cancelled': return '❌ Cancelled';
      default: return token.status;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Your Token</h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => fetchTokenStatus()}
                  disabled={refreshing}
                  className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition"
                  title="Refresh"
                >
                  <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
                </button>
                <button 
                  onClick={() => navigate('/customer')}
                  className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition text-sm flex items-center gap-2"
                >
                  <ArrowLeft size={16} />
                  Back
                </button>
              </div>
            </div>
            <div className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor()}`}>
              {getStatusText()}
            </div>
          </div>

          {/* Token Display */}
          <div className="p-8">
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-8 text-center mb-6 border-4 border-dashed border-green-300">
              <div className="text-sm text-gray-600 mb-2">TOKEN NUMBER</div>
              <div className="text-7xl font-bold text-green-600 mb-4">{token.tokenId}</div>
              
              {/* QR Code - Fixed */}
              <div className="flex justify-center mb-4">
                <div className="bg-white p-3 rounded-lg">
                  <QRCodeSVG value={token.tokenId} size={100} />
                </div>
              </div>
              <div className="text-gray-700 font-semibold">{token.serviceType}</div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="text-center">
                  <div className="text-3xl mb-2">👥</div>
                  <div className="text-2xl font-bold text-gray-800">
                    {token.position || 0}
                  </div>
                  <div className="text-sm text-gray-600">Ahead of You</div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="text-center">
                  <div className="text-3xl mb-2">⏱️</div>
                  <div className="text-2xl font-bold text-gray-800">
                    {token.estimatedWaitTime || 0}
                  </div>
                  <div className="text-sm text-gray-600">Minutes Wait</div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="text-center">
                  <div className="text-3xl mb-2">🏢</div>
                  <div className="text-2xl font-bold text-gray-800">
                    C-{token.counterId}
                  </div>
                  <div className="text-sm text-gray-600">Your Counter</div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="text-center">
                  <div className="text-3xl mb-2">📋</div>
                  <div className="text-lg font-bold text-gray-800">
                    {token.serviceType.split(' ')[0]}
                  </div>
                  <div className="text-sm text-gray-600">
                    {token.serviceType.split(' ').slice(1).join(' ')}
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Details */}
            {token.customerName && (
              <div className="bg-blue-50 rounded-xl p-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-gray-600">Customer Name</div>
                    <div className="font-semibold text-gray-800">{token.customerName}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Phone Number</div>
                    <div className="font-semibold text-gray-800">{token.customerPhone}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Notification for next turn */}
            {token.status === 'waiting' && token.position <= 2 && (
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded mb-4">
                <div className="flex items-start gap-3">
                  <Bell className="text-yellow-600 mt-1" size={20} />
                  <div>
                    <div className="font-semibold text-gray-800">You're Next!</div>
                    <div className="text-sm text-gray-600">
                      Please move towards Counter {token.counterId}. Your turn will be called shortly.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Serving notification */}
            {token.status === 'serving' && (
              <div className="bg-green-50 border-l-4 border-green-400 p-4 rounded mb-4 animate-pulse">
                <div className="flex items-start gap-3">
                  <Bell className="text-green-600 mt-1" size={20} />
                  <div>
                    <div className="font-semibold text-green-800">Your Turn!</div>
                    <div className="text-sm text-green-700">
                      Please proceed to Counter {token.counterId} immediately.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Completed message */}
            {token.status === 'completed' && (
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded mb-4">
                <div className="text-center">
                  <div className="text-4xl mb-2">🎉</div>
                  <div className="font-semibold text-blue-800 mb-2">Service Completed!</div>
                  <div className="text-sm text-blue-700">
                    Thank you for using GUVNL DISCOM Queue Management System
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            {token.status === 'waiting' && (
              <div className="flex gap-3">
                <button 
                  onClick={() => fetchTokenStatus()}
                  className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition flex items-center justify-center gap-2"
                >
                  <RefreshCw size={18} />
                  Refresh Status
                </button>
                <button 
                  onClick={handleCancelToken}
                  className="flex-1 border-2 border-gray-300 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-50 transition flex items-center justify-center gap-2"
                >
                  <X size={18} />
                  Cancel Token
                </button>
              </div>
            )}

            {token.status === 'completed' && (
              <button
                onClick={() => navigate('/customer')}
                className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition"
              >
                Generate New Token
              </button>
            )}
          </div>
        </div>

        {/* Help Information */}
        <div className="mt-6 bg-white/80 backdrop-blur rounded-xl p-4">
          <h3 className="font-semibold text-gray-800 mb-2">📱 Need Help?</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• This page updates automatically every 30 seconds</li>
            <li>• You can refresh manually using the refresh button</li>
            <li>• Please arrive at the counter when your turn is called</li>
            <li>• For assistance, contact counter staff</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default TokenStatus;