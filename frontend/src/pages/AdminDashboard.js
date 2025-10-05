// src/pages/AdminDashboard.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tokenAPI, counterAPI, statisticsAPI, authAPI } from '../services/api';
import socketService from '../services/socket';
import toast from 'react-hot-toast';
import { LogOut, RefreshCw, Download, TrendingUp, Users, Clock, Star, Activity } from 'lucide-react';

function AdminDashboard() {
  const navigate = useNavigate();
  const [counters, setCounters] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchAllData();

    // Listen to socket events for real-time updates
    socketService.onTokenGenerated(() => fetchAllData());
    socketService.onTokenCalled(() => fetchAllData());
    socketService.onTokenCompleted(() => fetchAllData());
    socketService.onCounterUpdated((data) => {
      setCounters(prev => prev.map(c => 
        c.counterId === data.counterId ? data : c
      ));
    });

    // Auto-refresh every minute
    const interval = setInterval(() => {
      fetchAllData(true);
    }, 60000);

    return () => {
      clearInterval(interval);
      socketService.off('tokenGenerated');
      socketService.off('tokenCalled');
      socketService.off('tokenCompleted');
      socketService.off('counterUpdated');
    };
  }, [selectedDate]);

  const fetchAllData = async (silent = false) => {
    if (!silent) setRefreshing(true);

    try {
      const [countersRes, tokensRes, statsRes] = await Promise.all([
        counterAPI.getAllCounters(),
        tokenAPI.getAllTokens({ date: selectedDate }),
        statisticsAPI.getDashboardStats()
      ]);

      setCounters(countersRes.data);
      setTokens(tokensRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      if (!silent) {
        toast.error('Failed to fetch dashboard data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    try {
      authAPI.logout();
      toast.success('Logged out successfully');
      navigate('/staff/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const exportReport = () => {
    try {
      const csvData = tokens.map(token => ({
        TokenID: token.tokenId,
        CustomerName: token.customerName || 'N/A',
        Phone: token.customerPhone || 'N/A',
        Service: token.serviceType,
        Status: token.status,
        Counter: `Counter ${token.counterId}`,
        CreatedAt: new Date(token.createdAt).toLocaleString(),
        CalledAt: token.calledAt ? new Date(token.calledAt).toLocaleString() : 'N/A',
        CompletedAt: token.completedAt ? new Date(token.completedAt).toLocaleString() : 'N/A',
        Rating: token.rating || 'N/A',
        Feedback: token.feedback || 'N/A'
      }));

      if (csvData.length === 0) {
        toast.error('No data to export');
        return;
      }

      const headers = Object.keys(csvData[0]).join(',');
      const rows = csvData.map(row => 
        Object.values(row).map(val => `"${val}"`).join(',')
      );
      const csv = [headers, ...rows].join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `DISCOM_Report_${selectedDate}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Report exported successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export report');
    }
  };

  const getFilteredTokens = () => {
    if (filterStatus === 'all') return tokens;
    return tokens.filter(t => t.status === filterStatus);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'waiting': return 'bg-orange-100 text-orange-700';
      case 'serving': return 'bg-green-100 text-green-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getCounterStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">🟢 Active</span>;
      case 'break':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">☕ Break</span>;
      case 'offline':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">⚫ Offline</span>;
      default:
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-2xl p-6 mb-6 shadow-xl">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
              <p className="text-purple-100">Welcome, {user.name} • System Overview & Management</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 rounded-lg text-gray-700 font-semibold"
                max={new Date().toISOString().split('T')[0]}
              />
              <button 
                onClick={() => fetchAllData()}
                disabled={refreshing}
                className="bg-white/20 hover:bg-white/30 p-3 rounded-lg transition disabled:opacity-50"
                title="Refresh"
              >
                <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
              </button>
              <button 
                onClick={exportReport}
                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition flex items-center gap-2"
              >
                <Download size={20} />
                Export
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

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-gray-600 font-semibold">Total Served</div>
              <TrendingUp className="text-green-500" size={24} />
            </div>
            <div className="text-4xl font-bold text-green-600 mb-1">
              {stats.tokensServed || 0}
            </div>
            <div className="text-xs text-gray-500">Customers today</div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-gray-600 font-semibold">In Queue</div>
              <Users className="text-orange-500" size={24} />
            </div>
            <div className="text-4xl font-bold text-orange-600 mb-1">
              {stats.tokensWaiting || 0}
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
              Waiting now
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-gray-600 font-semibold">Avg Wait</div>
              <Clock className="text-blue-500" size={24} />
            </div>
            <div className="text-4xl font-bold text-blue-600 mb-1">
              {stats.avgWaitTime?.toFixed(1) || 0}
            </div>
            <div className="text-xs text-gray-500">Minutes</div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-gray-600 font-semibold">Satisfaction</div>
              <Star className="text-purple-500" size={24} />
            </div>
            <div className="text-4xl font-bold text-purple-600 mb-1">
              {stats.customerSatisfaction || 0}%
            </div>
            <div className="text-xs text-gray-500">Rating</div>
          </div>
        </div>

        {/* Counters Grid */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Activity size={28} className="text-purple-600" />
            Counter Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {counters.map(counter => (
              <div 
                key={counter.counterId} 
                className="bg-white rounded-xl p-5 shadow-lg hover:shadow-xl transition transform hover:scale-105"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">{counter.counterName}</h3>
                    <p className="text-xs text-gray-500 mt-1">{counter.serviceType}</p>
                  </div>
                  {getCounterStatusBadge(counter.status)}
                </div>

                {counter.staffName && (
                  <div className="mb-3 pb-3 border-b border-gray-100">
                    <div className="text-xs text-gray-500">Staff Member</div>
                    <div className="text-sm font-semibold text-gray-700 flex items-center gap-1">
                      👤 {counter.staffName}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">Current</div>
                    <div className="font-bold text-gray-800">
                      {counter.currentToken || '-'}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">Served</div>
                    <div className="font-bold text-gray-800">
                      {counter.tokensServedToday || 0}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">Avg Service Time</span>
                    <span className="font-semibold text-gray-700">
                      {counter.avgServiceTime?.toFixed(1) || 0} min
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tokens Table */}
        <div className="bg-white rounded-2xl p-6 shadow-xl">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              📊 Token Management
            </h2>
            
            {/* Filter Buttons */}
            <div className="flex gap-2 flex-wrap">
              {['all', 'waiting', 'serving', 'completed', 'cancelled'].map(status => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    filterStatus === status
                      ? 'bg-purple-500 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                  {status === 'waiting' && stats.tokensWaiting > 0 && (
                    <span className="ml-1 bg-white text-purple-600 px-2 py-0.5 rounded-full text-xs">
                      {stats.tokensWaiting}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Token</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Service</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Counter</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Time</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {getFilteredTokens().slice(0, 50).map(token => (
                  <tr key={token._id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-4">
                      <span className="font-bold text-lg text-gray-800">{token.tokenId}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm font-semibold text-gray-800">
                        {token.customerName || 'Anonymous'}
                      </div>
                      <div className="text-xs text-gray-500">{token.customerPhone || '-'}</div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-700">{token.serviceType}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm font-semibold text-gray-700">
                        Counter {token.counterId}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(token.status)}`}>
                        {token.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-xs text-gray-600">
                        {new Date(token.createdAt).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {token.rating ? (
                        <div className="flex items-center gap-1">
                          <Star className="text-yellow-400 fill-yellow-400" size={16} />
                          <span className="text-sm font-bold text-gray-800">{token.rating}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {getFilteredTokens().length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📭</div>
                <p className="text-gray-500 font-semibold">No tokens found for the selected filter</p>
              </div>
            )}
          </div>

          {getFilteredTokens().length > 50 && (
            <div className="mt-6 text-center text-sm text-gray-500 bg-gray-50 py-3 rounded-lg">
              Showing 50 of {getFilteredTokens().length} tokens
            </div>
          )}
        </div>

        {/* System Status Cards */}
        <div className="mt-6 grid md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-green-50 to-green-100 border-l-4 border-green-500 p-5 rounded-lg shadow">
            <h3 className="font-bold text-green-800 mb-2 flex items-center gap-2">
              ✅ System Status
            </h3>
            <p className="text-sm text-green-700">All systems operational and running smoothly</p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-l-4 border-blue-500 p-5 rounded-lg shadow">
            <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
              👥 Active Staff
            </h3>
            <p className="text-sm text-blue-700">
              {counters.filter(c => c.status === 'active').length} of {counters.length} counters active
            </p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-l-4 border-purple-500 p-5 rounded-lg shadow">
            <h3 className="font-bold text-purple-800 mb-2 flex items-center gap-2">
              📈 Performance
            </h3>
            <p className="text-sm text-purple-700">
              {stats.tokensServed} customers served successfully today
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;