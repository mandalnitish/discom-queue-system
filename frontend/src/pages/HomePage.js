// ==================== HomePage.js ====================
// src/pages/HomePage.js
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Camera, BarChart3, Clock, Bell, TrendingUp } from 'lucide-react';

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        {/* Animated Header */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="inline-block bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-4 rounded-full mb-6 shadow-2xl transform hover:scale-105 transition-transform duration-300">
            <h1 className="text-4xl font-bold">GUVNL DISCOM</h1>
          </div>
          <p className="text-2xl text-gray-700 font-semibold mb-2">Queue Management System</p>
          <p className="text-md text-gray-500 flex items-center justify-center gap-2">
            <TrendingUp size={16} className="text-green-500" />
            Smart, Fast, Efficient Service
          </p>
        </div>

        {/* Main Portal Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl w-full mb-12">
          {/* Customer Portal Card */}
          <div 
            onClick={() => navigate('/customer')}
            className="group bg-white rounded-3xl p-10 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:scale-105 hover:-translate-y-2 border-2 border-transparent hover:border-green-400"
          >
            <div className="w-20 h-20 bg-gradient-to-br from-green-400 via-green-500 to-green-600 rounded-full flex items-center justify-center mb-6 mx-auto group-hover:rotate-12 transition-transform duration-300 shadow-lg">
              <Users className="text-white" size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 text-center mb-3">
              Customer Portal
            </h3>
            <p className="text-gray-600 text-center text-sm leading-relaxed">
              Generate your token instantly and track your queue status in real-time
            </p>
            <div className="mt-6 text-center">
              <span className="inline-flex items-center text-green-600 font-semibold text-sm group-hover:gap-2 transition-all">
                Get Started
                <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </div>
          </div>

          {/* Staff Portal Card */}
          <div 
            onClick={() => navigate('/staff/login')}
            className="group bg-white rounded-3xl p-10 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:scale-105 hover:-translate-y-2 border-2 border-transparent hover:border-orange-400"
          >
            <div className="w-20 h-20 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 rounded-full flex items-center justify-center mb-6 mx-auto group-hover:rotate-12 transition-transform duration-300 shadow-lg">
              <Camera className="text-white" size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 text-center mb-3">
              Staff Login
            </h3>
            <p className="text-gray-600 text-center text-sm leading-relaxed">
              Manage your counter efficiently and serve customers seamlessly
            </p>
            <div className="mt-6 text-center">
              <span className="inline-flex items-center text-orange-600 font-semibold text-sm group-hover:gap-2 transition-all">
                Staff Access
                <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </div>
          </div>

          {/* Admin Portal Card */}
          <div 
            onClick={() => navigate('/admin/dashboard')}
            className="group bg-white rounded-3xl p-10 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:scale-105 hover:-translate-y-2 border-2 border-transparent hover:border-purple-400"
          >
            <div className="w-20 h-20 bg-gradient-to-br from-purple-400 via-purple-500 to-purple-600 rounded-full flex items-center justify-center mb-6 mx-auto group-hover:rotate-12 transition-transform duration-300 shadow-lg">
              <BarChart3 className="text-white" size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 text-center mb-3">
              Admin Panel
            </h3>
            <p className="text-gray-600 text-center text-sm leading-relaxed">
              Monitor all counters and analyze system performance with live analytics
            </p>
            <div className="mt-6 text-center">
              <span className="inline-flex items-center text-purple-600 font-semibold text-sm group-hover:gap-2 transition-all">
                Admin Access
                <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </div>
          </div>
        </div>

        {/* Statistics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl w-full mb-12">
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
            <div className="text-4xl font-bold text-green-600 mb-2">75%</div>
            <div className="text-sm text-gray-600 font-medium">Reduced Wait Time</div>
          </div>
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
            <div className="text-4xl font-bold text-green-600 mb-2">90%</div>
            <div className="text-sm text-gray-600 font-medium">Customer Satisfaction</div>
          </div>
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
            <div className="text-4xl font-bold text-green-600 mb-2">50+</div>
            <div className="text-sm text-gray-600 font-medium">Daily Customers</div>
          </div>
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
            <div className="text-4xl font-bold text-green-600 mb-2">5 min</div>
            <div className="text-sm text-gray-600 font-medium">Avg Service Time</div>
          </div>
        </div>

        {/* Features Section */}
        <div className="max-w-5xl w-full bg-white/60 backdrop-blur-lg rounded-3xl p-8 shadow-xl mb-8">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-8">✨ Key Features</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center p-4">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="text-blue-600" size={32} />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">Real-Time Updates</h3>
              <p className="text-sm text-gray-600">Live queue status and instant notifications</p>
            </div>
            <div className="text-center p-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bell className="text-green-600" size={32} />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">SMS Alerts</h3>
              <p className="text-sm text-gray-600">Get notified when your turn approaches</p>
            </div>
            <div className="text-center p-4">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="text-purple-600" size={32} />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">Analytics</h3>
              <p className="text-sm text-gray-600">Performance tracking and insights</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p className="mb-1">© 2025 GUVNL DISCOM Queue Management System</p>
          <p className="text-xs">Team TM000512 | Vikas Saptah Hackathon 2025</p>
          <p className="text-xs mt-1">Powered by SSIP 2.0 | Gujarat Knowledge Society</p>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
