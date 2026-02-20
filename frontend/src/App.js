import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import Attractions from './components/Attractions';
import Hostels from './components/Hostels';
import BookingForm from './components/BookingForm';
import MyBookings from './components/MyBookings';
import Profile from './components/Profile';
import Feedback from './components/Feedback';
import Footer from './components/Footer'; 

// Admin Components
import AdminRoute from './components/admin/AdminRoute';
import AdminNavbar from './components/admin/AdminNavbar';
import AdminDashboard from './components/admin/AdminDashboard';
import UsersManagement from './components/admin/UsersManagement';
import BookingsManagement from './components/admin/BookingsManagement';
import FeedbackManagement from './components/admin/FeedbackManagement';

// Owner Components
import OwnerRoute from './components/owner/OwnerRoutes';
import OwnerNavbar from './components/owner/OwnerNavbar';
import OwnerDashboard from './components/owner/OwnerDashboard';
import OwnerBookingsManagement from './components/owner/OwnerBookingsManagement';
import OwnerGuestsManagement from './components/owner/OwnerGuestsManagement';
import OwnerHostelsManagement from './components/owner/OwnerHostelsManagement';
import OwnerFeedbackManagement from './components/owner/OwnerFeedbackManagement';

import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser));
      setToken(savedToken);
    }
  }, []);

  const handleLogin = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', authToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  const AdminLayout = ({ children }) => (
    <>
      <AdminNavbar user={user} onLogout={handleLogout} />
      {children}
    </>
  );

  const OwnerLayout = ({ children }) => (
    <>
      <OwnerNavbar user={user} onLogout={handleLogout} />
      {children}
    </>
  );

  const UserLayout = ({ children }) => (
    <>
      <Navbar user={user} onLogout={handleLogout} />
      <div className="container">{children}</div>
      <Footer />
    </>
  );

  return (
    <Router>
      <div className="App">
        <Routes>
          {/* User Routes */}
          <Route path="/" element={<UserLayout><Home /></UserLayout>} />
          <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'owner' ? '/owner' : '/'} /> : <UserLayout><Login onLogin={handleLogin} /></UserLayout>} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <UserLayout><Register onLogin={handleLogin} /></UserLayout>} />
          <Route path="/attractions" element={<UserLayout><Attractions /></UserLayout>} />
          <Route path="/hostels" element={<UserLayout><Hostels user={user} /></UserLayout>} />
          <Route path="/booking/:id" element={user ? <UserLayout><BookingForm user={user} token={token} /></UserLayout> : <Navigate to="/login" />} />
          <Route path="/my-bookings" element={user ? <UserLayout><MyBookings token={token} /></UserLayout> : <Navigate to="/login" />} />
          <Route path="/profile" element={user ? <UserLayout><Profile user={user} /></UserLayout> : <Navigate to="/login" />} />
          <Route path="/feedback" element={user ? <UserLayout><Feedback token={token} /></UserLayout> : <Navigate to="/login" />} />
          
          {/* Admin Routes */}
          <Route path="/admin" element={<AdminRoute user={user}><AdminLayout><AdminDashboard token={token} /></AdminLayout></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute user={user}><AdminLayout><UsersManagement token={token} /></AdminLayout></AdminRoute>} />
          <Route path="/admin/bookings" element={<AdminRoute user={user}><AdminLayout><BookingsManagement token={token} /></AdminLayout></AdminRoute>} />
          <Route path="/admin/feedback" element={<AdminRoute user={user}><AdminLayout><FeedbackManagement token={token} /></AdminLayout></AdminRoute>} />
        
          {/* Owner Routes */}
          <Route path="/owner" element={<OwnerRoute user={user}><OwnerLayout><OwnerDashboard token={token} /></OwnerLayout></OwnerRoute>} />
          <Route path="/owner/bookings" element={<OwnerRoute user={user}><OwnerLayout><OwnerBookingsManagement token={token} /></OwnerLayout></OwnerRoute>} />
          <Route path="/owner/guests" element={<OwnerRoute user={user}><OwnerLayout><OwnerGuestsManagement token={token} /></OwnerLayout></OwnerRoute>} />
          <Route path="/owner/hostels" element={<OwnerRoute user={user}><OwnerLayout><OwnerHostelsManagement token={token} /></OwnerLayout></OwnerRoute>} />
          <Route path="/owner/feedback" element={
          <OwnerRoute user={user}>
            <OwnerNavbar user={user} onLogout={handleLogout} />
            <OwnerFeedbackManagement token={token} />
          </OwnerRoute>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;