import React from 'react';

const BookList = ({ books, onBookSelect, onToggleCache, favoriteBooks }) => {
  if (!books || books.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">暂无书籍数据</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {books.map((book) => {
        // 检查书籍是否已缓存（现在用爱心颜色表示缓存状态）
        // 四大名著默认已缓存
        const isCached = book.id.startsWith('default-') || favoriteBooks.some(fav => fav.id === book.id);
        
        return (
          <div
            key={book.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden transition-shadow hover:shadow-lg relative"
          >
            {/* 缓存按钮 - 用爱心表示缓存状态，红色表示已缓存，白色表示未缓存 */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleCache(book.id);
              }}
              className={`absolute top-2 right-2 p-2 rounded-full transition-colors ${isCached ? 'bg-red-500 text-white' : 'bg-white/80 text-gray-600 hover:bg-white'}`}
              title={isCached ? '取消缓存' : '缓存当前书籍'}
            >
              {isCached ? '❤️' : '🤍'}
            </button>
            <div 
              className="p-4 cursor-pointer"
              onClick={() => onBookSelect(book)}
            >
              <h3 className="text-lg font-semibold mb-2 dark:text-white">{book.title}</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm mb-2">
                {book.author}
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-sm line-clamp-2">
                {book.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default BookList;