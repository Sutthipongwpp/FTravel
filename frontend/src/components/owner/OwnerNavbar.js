import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function OwnerNavbar({ onLogout, user }) {
  const location = useLocation();
  
  const isActive = (path) => location.pathname === path ? 'active-link' : '';

  return (
    <nav className="admin-navbar">
      <div className="admin-navbar-content">
        <Link to="/owner" className="admin-brand">
          แผงเจ้าของที่พัก
        </Link>
        <div className="admin-menu">
          <Link to="/owner" className={`admin-link ${isActive('/owner')}`}>
            แดชบอร์ด
          </Link>
          <Link to="/owner/hostels" className={`admin-link ${isActive('/owner/hostels')}`}>
            ที่พัก
          </Link>
          <Link to="/owner/bookings" className={`admin-link ${isActive('/owner/bookings')}`}>
            การจอง
          </Link>
          <Link to="/owner/feedback" className={`admin-link ${isActive('/owner/feedback')}`}>
            Feedback
          </Link>
          <Link to="/owner/guests" className={`admin-link ${isActive('/owner/guests')}`}>
            ผู้เข้าพัก
          </Link>
          <div className="admin-user-info">
            <span>👤 {user.name}</span>
            <button onClick={onLogout} className="btn-danger">ออกจากระบบ</button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default OwnerNavbar;