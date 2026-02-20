import React from 'react';
import { SITE_CONFIG } from '../config/site';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-section">
          <h3>{SITE_CONFIG.logo} {SITE_CONFIG.name}</h3>
          <p>{SITE_CONFIG.description}</p>
        </div>
        
        <div className="footer-section">
          <h4>ติดต่อเรา</h4>
          <p>📧 {SITE_CONFIG.contact.email}</p>
          <p>📞 {SITE_CONFIG.contact.phone}</p>
        </div>
        
        <div className="footer-section">
          <h4>ติดตามเรา</h4>
          <div className="social-links">
            <a href={SITE_CONFIG.social.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
            <a href={SITE_CONFIG.social.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href={SITE_CONFIG.social.line} target="_blank" rel="noopener noreferrer"></a>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p>{SITE_CONFIG.copyright}</p>
      </div>
    </footer>
  );
}

export default Footer;