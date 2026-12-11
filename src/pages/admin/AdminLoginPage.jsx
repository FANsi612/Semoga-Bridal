import React from 'react';
import LoginPage from '../LoginPage';

export default function AdminLoginPage(props) {
  return <LoginPage {...props} redirectPath="admin-dashboard" />;
}
