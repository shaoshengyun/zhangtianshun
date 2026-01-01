import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const Register = ({ onToggleToLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // 添加单独的字段错误状态
  const [usernameError, setUsernameError] = useState('');
  
  const { register, checkUsernameExists } = useAuth();
  
  // 实时检查用户名是否已存在
  const handleUsernameBlur = () => {
    if (username.trim()) {
      if (checkUsernameExists(username)) {
        setUsernameError('用户名已存在');
      } else {
        setUsernameError('');
      }
    } else {
      setUsernameError('');
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setUsernameError('');
    
    // 检查用户名是否已存在
    if (checkUsernameExists(username)) {
      setUsernameError('用户名已存在');
      return;
    }
    
    // 检查密码是否匹配
    if (password !== confirmPassword) {
      setError('两次输入的密码不匹配');
      return;
    }
    
    // 检查密码强度（简单验证）
    if (password.length < 6) {
      setError('密码长度至少为6个字符');
      return;
    }
    
    setIsLoading(true);
    
    try {
      await register(username, password);
      // 注册成功后，显示成功提示
      setSuccess('注册成功！即将跳转到登录界面...');
      // 2秒后跳转到登录界面
      setTimeout(() => {
        onToggleToLogin();
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-md w-full p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-800 dark:text-white">用户注册</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-md">
          {error}
        </div>
      )}
      
      {success && (
        <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 rounded-md">
          {success}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            用户名
          </label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onBlur={handleUsernameBlur}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="请输入用户名"
            required
            disabled={isLoading}
          />
          {usernameError && <p className="text-red-500 text-xs mt-1">{usernameError}</p>}
        </div>
        
        <div className="mb-4">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            密码
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="请输入密码（至少6个字符）"
            required
            disabled={isLoading}
          />
        </div>
        
        <div className="mb-6">
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            确认密码
          </label>
          <input
            type="password"
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="请再次输入密码"
            required
            disabled={isLoading}
          />
        </div>
        
        <button
          type="submit"
          className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:bg-green-400"
          disabled={isLoading}
        >
          {isLoading ? '注册中...' : '注册'}
        </button>
        
        <div className="mt-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            已有账号？ 
            <button
              type="button"
              onClick={onToggleToLogin}
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              立即登录
            </button>
          </p>
        </div>
      </form>
    </div>
  );
};

export default Register;
