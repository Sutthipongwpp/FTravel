import React from 'react';
import { Navigate } from 'react-router-dom';

function OwnerRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  if (user.role !== 'owner') {
    return <Navigate to="/" />;
  }

  return children;
}

export default OwnerRoute;