import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import Login from './Login';
import Register from './Register';
import ResetPassword from './ResetPassword';

const Auth = () => {
  const { theme, currentTheme } = useTheme();
  const [authMode, setAuthMode] = useState('login');
  
  const toggleToRegister = () => setAuthMode('register');
  const toggleToLogin = () => setAuthMode('login');
  const toggleToResetPassword = () => setAuthMode('reset');
  
  return (
    <div 
      className={`flex justify-center items-center min-h-screen transition-colors duration-300 ${theme === 'dark' ? 'dark' : ''}`}
      style={{
        backgroundColor: currentTheme.backgroundColor,
        color: currentTheme.textColor,
      }}
    >
      {authMode === 'login' ? (
        <Login 
          onToggleToRegister={toggleToRegister} 
          onToggleToResetPassword={toggleToResetPassword}
        />
      ) : authMode === 'register' ? (
        <Register onToggleToLogin={toggleToLogin} />
      ) : (
        <ResetPassword onToggleToLogin={toggleToLogin} />
      )}
    </div>
  );
};

export default Auth;
