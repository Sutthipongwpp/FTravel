import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function AdminNavbar({ onLogout, user }) {
  const location = useLocation();
  
  const isActive = (path) => location.pathname === path ? 'active-link' : '';

  return (
    <nav className="admin-navbar">
      <div className="admin-navbar-content">
        <Link to="/admin" className="admin-brand">
          แผงผู้ดูแลระบบ
        </Link>
        <div className="admin-menu">
          <Link to="/admin" className={`admin-link ${isActive('/admin')}`}>
            แดชบอร์ด
          </Link>
          <Link to="/admin/users" className={`admin-link ${isActive('/admin/users')}`}>
            ผู้ใช้
          </Link>
          <Link to="/admin/feedback" className={`admin-link ${isActive('/admin/feedback')}`}>
            Feedback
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

export default AdminNavbar;