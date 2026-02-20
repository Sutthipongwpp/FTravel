import React from 'react';
import { Link } from 'react-router-dom';

function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/" className="navbar-brand">FTravel</Link>
        <div className="navbar-menu">
          <Link to="/" className="navbar-link">หน้าแรก</Link>
          <Link to="/attractions" className="navbar-link">สถานที่ท่องเที่ยว</Link>  {/* ← เพิ่ม */}
          <Link to="/hostels" className="navbar-link">ที่พัก</Link>
          {user && user.role === 'user' && (
            <Link to="/feedback" className="navbar-link">Feedback</Link>
          )}
          {user ? (
            <>
              {user.role === 'admin' ? (
                <Link to="/admin" className="btn-primary">แผงผู้ดูแลระบบ</Link>
              ) : (
                <Link to="/my-bookings" className="navbar-link">การจองของฉัน</Link>
              )}
              <Link to="/profile" className="navbar-link">👤 {user.name}</Link>
              <button onClick={onLogout} className="btn-danger">ออกจากระบบ</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">เข้าสู่ระบบ</Link>
              <Link to="/register" className="btn-primary">สมัครสมาชิก</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;