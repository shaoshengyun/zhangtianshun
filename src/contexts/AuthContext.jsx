import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  register as registerService, 
  login as loginService, 
  logout as logoutService, 
  getCurrentUser, 
  updateCurrentUser,
  addBookToFavorites as addBookToFavoritesService,
  removeBookFromFavorites as removeBookFromFavoritesService,
  updateUserMusicList as updateUserMusicListService,
  checkUsernameExists as checkUsernameExistsService
} from '../services/userService';

// 创建Auth Context
const AuthContext = createContext(null);

// Auth Provider组件
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // 初始化：检查是否有已登录用户
  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setIsLoading(false);
  }, []);
  
  // 注册新用户
  const register = async (username, password) => {
    setIsLoading(true);
    try {
      const newUser = registerService(username, password);
      // 注册成功后不自动登录，返回登录界面让用户手动登录
      return newUser;
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };
  
  // 用户登录
  const login = async (username, password) => {
    setIsLoading(true);
    try {
      const loggedInUser = loginService(username, password);
      setUser(loggedInUser);
      return loggedInUser;
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };
  
  // 用户注销
  const logout = () => {
    logoutService();
    setUser(null);
  };
  
  // 更新用户数据
  const updateUser = (updates) => {
    try {
      const updatedUser = updateCurrentUser(updates);
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      throw error;
    }
  };
  
  // 添加书籍到收藏
  const addToFavorites = (book) => {
    try {
      const updatedUser = addBookToFavoritesService(book);
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      throw error;
    }
  };
  
  // 从收藏中移除书籍
  const removeFromFavorites = (bookId) => {
    try {
      const updatedUser = removeBookFromFavoritesService(bookId);
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      throw error;
    }
  };
  
  // 更新音乐列表
  const updateMusicList = (musicList) => {
    try {
      const updatedUser = updateUserMusicListService(musicList);
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      throw error;
    }
  };
  
  // 检查用户名是否已存在
  const checkUsernameExists = (username) => {
    return checkUsernameExistsService(username);
  };

  // 提供Context值
  const contextValue = {
    user,
    isLoading,
    register,
    login,
    logout,
    updateUser,
    addToFavorites,
    removeFromFavorites,
    updateMusicList,
    checkUsernameExists,
    isAuthenticated: !!user
  };
  
  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// 自定义Hook，用于组件访问Auth Context
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth必须在AuthProvider内使用');
  }
  
  return context;
};
