import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const Login = ({ onToggleToRegister, onToggleToResetPassword }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    try {
      await login(username, password);
      // 登录成功后，使用更友好的提示方式
      // 由于使用了AuthContext，登录成功后会自动更新全局状态
      // 应用会自动跳转到主界面
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-md w-full p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-800 dark:text-white">用户登录</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-md">
          {error}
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
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="请输入用户名"
            required
            disabled={isLoading}
          />
        </div>
        
        <div className="mb-6">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            密码
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="请输入密码"
            required
            disabled={isLoading}
          />
        </div>
        
        <button
          type="submit"
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400"
          disabled={isLoading}
        >
          {isLoading ? '登录中...' : '登录'}
        </button>
        
        <div className="mt-4">
          <div className="text-center mb-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              还没有账号？ 
              <button
                type="button"
                onClick={onToggleToRegister}
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                立即注册
              </button>
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              忘记密码？ 
              <button
                type="button"
                onClick={onToggleToResetPassword}
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                重置密码
              </button>
            </p>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Login;
