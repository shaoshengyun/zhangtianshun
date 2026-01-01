import React, { createContext, useState, useEffect, useContext } from 'react';

const themes = {
  light: {
    name: '默认',
    backgroundColor: '#ffffff',
    textColor: '#213547',
    primaryColor: '#646cff',
  },
  bark: {
    name: '树皮色',
    backgroundColor: '#F0E6D2',
    textColor: '#5C4033',
    primaryColor: '#8B7355',
  },
  warm: {
    name: '温暖护眼',
    backgroundColor: '#F5F5DC',
    textColor: '#5D4037',
    primaryColor: '#8B4513',
  },
  forest: {
    name: '森林护眼',
    backgroundColor: '#E8F5E8',
    textColor: '#2E7D32',
    primaryColor: '#4CAF50',
  },
  dark: {
    name: '夜间模式',
    backgroundColor: '#242424',
    textColor: 'rgba(255, 255, 255, 0.87)',
    primaryColor: '#646cff',
  },
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme && themes[savedTheme]) {
      setTheme(savedTheme);
    }
  }, []);

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const currentTheme = themes[theme];

  return (
    <ThemeContext.Provider value={{ theme, changeTheme, themes, currentTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};