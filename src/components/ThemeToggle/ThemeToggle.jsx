import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const ThemeToggle = () => {
  const { theme, changeTheme, themes } = useTheme();

  return (
    <div className="flex items-center space-x-2">
      <span className="text-sm font-medium dark:text-white">主题:</span>
      <select
        value={theme}
        onChange={(e) => changeTheme(e.target.value)}
        className="px-3 py-1 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {Object.entries(themes).map(([key, value]) => (
          <option key={key} value={key}>
            {value.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default ThemeToggle;