// 简单的用户认证服务，使用localStorage存储用户数据

// 模拟数据库，实际项目中应使用后端API
const USERS_KEY = 'reading-platform-users';
const CURRENT_USER_KEY = 'reading-platform-current-user';

// 获取所有用户
const getUsers = () => {
  const users = localStorage.getItem(USERS_KEY);
  return users ? JSON.parse(users) : [];
};

// 检查用户名是否已存在
export const checkUsernameExists = (username) => {
  const users = getUsers();
  return users.some(user => user.username === username);
};

// 检查邮箱是否已存在
export const checkEmailExists = (email) => {
  const users = getUsers();
  return users.some(user => user.email === email);
};

// 保存所有用户
const saveUsers = (users) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

// 注册新用户
export const register = (username, password) => {
  const users = getUsers();
  
  // 检查用户名是否已存在
  if (users.find(user => user.username === username)) {
    throw new Error('用户名已存在');
  }
  
  // 创建新用户
  const newUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    username,
    password, // 实际项目中应使用密码哈希
    createdAt: new Date().toISOString(),
    favoriteBooks: [],
    musicList: []
  };
  
  // 保存新用户
  users.push(newUser);
  saveUsers(users);
  
  // 注册成功后不自动登录，返回新用户对象
  return newUser;
};

// 用户登录
export const login = (username, password) => {
  const users = getUsers();
  
  // 优先判断用户是否存在
  const user = users.find(user => user.username === username);
  
  if (!user) {
    throw new Error('没有该用户');
  }
  
  // 如果用户存在，再检查密码是否正确
  if (user.password !== password) {
    throw new Error('用户名或密码错误');
  }
  
  // 保存当前用户
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  
  return user;
};

// 获取当前登录用户
export const getCurrentUser = () => {
  const user = localStorage.getItem(CURRENT_USER_KEY);
  return user ? JSON.parse(user) : null;
};

// 更新当前用户数据
export const updateCurrentUser = (updates) => {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error('用户未登录');
  }
  
  const users = getUsers();
  const updatedUser = { ...currentUser, ...updates };
  
  // 更新用户列表中的用户数据
  const updatedUsers = users.map(user => 
    user.id === currentUser.id ? updatedUser : user
  );
  
  saveUsers(updatedUsers);
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updatedUser));
  
  return updatedUser;
};

// 用户注销
export const logout = () => {
  localStorage.removeItem(CURRENT_USER_KEY);
};

// 重置密码
export const resetPassword = (username, newPassword) => {
  const users = getUsers();
  const userIndex = users.findIndex(user => user.username === username);
  
  if (userIndex === -1) {
    throw new Error('该用户名未注册');
  }
  
  // 检查新密码是否与旧密码相同
  if (users[userIndex].password === newPassword) {
    throw new Error('新密码不能与旧密码相同');
  }
  
  // 更新密码
  users[userIndex].password = newPassword;
  saveUsers(users);
  
  // 如果当前用户是该用户，更新当前用户数据
  const currentUser = getCurrentUser();
  if (currentUser && currentUser.username === username) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(users[userIndex]));
  }
  
  return users[userIndex];
};

// 添加书籍到用户收藏
export const addBookToFavorites = (book) => {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error('用户未登录');
  }
  
  // 检查书籍是否已在收藏中
  if (currentUser.favoriteBooks.some(b => b.id === book.id)) {
    return currentUser;
  }
  
  const updatedUser = {
    ...currentUser,
    favoriteBooks: [...currentUser.favoriteBooks, book]
  };
  
  return updateCurrentUser(updatedUser);
};

// 从用户收藏中移除书籍
export const removeBookFromFavorites = (bookId) => {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error('用户未登录');
  }
  
  const updatedUser = {
    ...currentUser,
    favoriteBooks: currentUser.favoriteBooks.filter(b => b.id !== bookId)
  };
  
  return updateCurrentUser(updatedUser);
};

// 更新用户音乐列表
export const updateUserMusicList = (musicList) => {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error('用户未登录');
  }
  
  const updatedUser = {
    ...currentUser,
    musicList
  };
  
  return updateCurrentUser(updatedUser);
};
