import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { MusicProvider } from './contexts/MusicContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ThemeToggle from './components/ThemeToggle/ThemeToggle';
import SearchBar from './components/SearchBar/SearchBar';
import BookList from './components/BookList/BookList';
import BookReader from './components/BookReader/BookReader';
import MusicPlayer from './components/MusicPlayer/MusicPlayer';
import Auth from './components/Auth/Auth';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MusicProvider>
          <AppContent />
        </MusicProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

function AppContent() {
  const { theme, currentTheme } = useTheme();
  const { user, isAuthenticated, isLoading, logout, addToFavorites, removeFromFavorites } = useAuth();
  const [books, setBooks] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [favoriteBooks, setFavoriteBooks] = useState([]);
  
  // 定义默认四大名著
  const defaultBooks = [
    {
      id: 'default-sanguo',
      title: '三国演义',
      author: '罗贯中',
      cover: 'https://via.placeholder.com/150',
      description: '中国古典四大名著之一，描写了从东汉末年到西晋初年之间近百年的历史风云。',
      content: '',
      format: 'txt',
      isLocal: false,
      isCached: false,
      filePath: '/shuben/三国演义.txt'
    },
    {
      id: 'default-shuihu',
      title: '水浒传',
      author: '施耐庵',
      cover: 'https://via.placeholder.com/150',
      description: '中国古典四大名著之一，讲述了北宋末年以宋江为首的108位好汉在梁山聚义的故事。',
      content: '',
      format: 'txt',
      isLocal: false,
      isCached: false,
      filePath: '/shuben/水浒传.txt'
    },
    {
      id: 'default-honglou',
      title: '红楼梦',
      author: '曹雪芹',
      cover: 'https://via.placeholder.com/150',
      description: '中国古典四大名著之一，以贾、史、王、薛四大家族的兴衰为背景，描绘了贾宝玉与林黛玉、薛宝钗的爱情悲剧。',
      content: '',
      format: 'txt',
      isLocal: false,
      isCached: false,
      filePath: '/shuben/红楼梦.txt'
    },
    {
      id: 'default-xiyou',
      title: '西游记',
      author: '吴承恩',
      cover: 'https://via.placeholder.com/150',
      description: '中国古典四大名著之一，讲述了唐僧师徒四人西天取经的传奇故事。',
      content: '',
      format: 'txt',
      isLocal: false,
      isCached: false,
      filePath: '/shuben/西游记.txt'
    }
  ];
  
  // 加载和更新书籍列表
  useEffect(() => {
    if (isAuthenticated) {
      try {
        // 获取用户收藏的书籍
        const userFavoriteBooks = user.favoriteBooks || [];
        // 合并默认四大名著和用户收藏书籍
        const combinedBooks = [...defaultBooks, ...userFavoriteBooks];
        
        // 去重，确保每本书只出现一次
        const uniqueBooks = [...new Map(combinedBooks.map(book => [book.id, book])).values()];
        
        // 分离用户书籍和四大名著
        const userBooks = uniqueBooks.filter(book => !book.id.startsWith('default-'));
        const allBooks = [...userBooks, ...defaultBooks];
        
        setFavoriteBooks(allBooks);
        setBooks(allBooks);
      } catch (error) {
        console.error('加载书籍失败:', error);
        // 出错时使用默认书籍
        setFavoriteBooks(defaultBooks);
        setBooks(defaultBooks);
      }
    }
  }, [user, isAuthenticated]);
  
  // 显示加载界面
  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen" style={{ backgroundColor: currentTheme.backgroundColor }}>
        <div className="text-center">
          <div className="text-4xl mb-4">⏳</div>
          <p style={{ color: currentTheme.textColor }}>加载中...</p>
        </div>
      </div>
    );
  }
  
  // 如果用户未登录，显示认证页面
  if (!isAuthenticated) {
    return <Auth />;
  }



  // 搜索书籍
  const handleSearch = (keyword) => {
    if (!keyword.trim()) {
      setBooks(favoriteBooks);
      return;
    }
    
    const lowerKeyword = keyword.toLowerCase();
    // 从收藏的书籍中搜索
    const filteredBooks = favoriteBooks.filter(book => 
      book.title.toLowerCase().includes(lowerKeyword) || 
      book.author.toLowerCase().includes(lowerKeyword) ||
      book.description.toLowerCase().includes(lowerKeyword)
    );
    
    setBooks(filteredBooks);
  };

  // 处理本地文件选择
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const fileExtension = file.name.split('.').pop().toLowerCase();
    
    // 拒绝不支持的格式
    if (!['txt', 'docx'].includes(fileExtension)) {
      alert('当前仅支持TXT或DOCX格式');
      return;
    }
    
    // 检查文件大小，限制为5MB
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_FILE_SIZE) {
      alert(`文件太大，当前仅支持5MB以内的文件，您的文件大小为${(file.size / (1024 * 1024)).toFixed(2)}MB`);
      return;
    }
    
    // 创建书籍对象
    const newBook = {
      id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: file.name.replace(/\.(txt|docx)$/i, ''), // 去掉文件扩展名
      author: '本地文件',
      cover: 'https://via.placeholder.com/150', // 默认封面
      description: `本地${fileExtension.toUpperCase()}文件`,
      format: fileExtension,
      isLocal: true, // 标记为本地文件
      isLocalFile: true, // 标记为本地文件，用于区分默认书籍
      isCached: false // 标记是否已缓存
    };

    // 对于不同格式使用不同的读取方式
    const reader = new FileReader();
    
    if (fileExtension === 'txt') {
      // TXT文件使用文本读取
      reader.onload = (e) => {
        newBook.content = e.target.result;
        // 添加到状态，不自动保存
        addLocalBookToState(newBook);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      // DOCX文件使用ArrayBuffer读取
      reader.onload = (e) => {
        // 将ArrayBuffer转换为base64字符串
        const arrayBuffer = e.target.result;
        
        // 保存base64字符串，以便存储到localStorage
        const binaryString = Array.from(new Uint8Array(arrayBuffer))
          .map(byte => String.fromCharCode(byte))
          .join('');
        const base64Content = btoa(binaryString);
        
        newBook.content = base64Content;
        newBook.isBase64 = true;
        
        // 添加到状态，不自动保存
        addLocalBookToState(newBook);
      };
      reader.readAsArrayBuffer(file);
    }
  };
  
  // 添加本地书籍到状态中，不自动保存
  const addLocalBookToState = (newBook) => {
    try {
      // 添加到用户收藏
      addToFavorites(newBook);
      
      // 创建新的收藏列表，确保包含四大名著和新的本地书籍
      // 1. 首先获取所有收藏的书籍，排除重复的四大名著
      const existingUserBooks = favoriteBooks.filter(b => !b.id.startsWith('default-'));
      // 2. 创建新的用户书籍列表，包含现有用户书籍和新书籍，确保不包含重复项
      const newUserBooks = [...existingUserBooks.filter(book => book.id !== newBook.id), newBook];
      // 3. 合并四大名著和新的用户书籍列表
      const updatedFavorites = [...defaultBooks, ...newUserBooks];
      
      // 更新收藏状态
      setFavoriteBooks(updatedFavorites);
      
      // 确保books状态始终包含所有收藏的书籍，且用户自己的书籍优先显示
      // 1. 首先添加用户自己的书籍（非四大名著）
      // 2. 然后添加四大名著
      const allBooks = [
        ...newUserBooks,
        ...defaultBooks
      ];
      setBooks(allBooks);
      
    } catch (error) {
      console.error('添加本地书籍失败:', error);
      alert('添加本地书籍失败，请检查浏览器存储限制或文件大小');
    }
  };
  

  
  // 处理书籍缓存状态切换 - 用爱心颜色表示缓存状态
  const handleToggleCache = (bookId) => {
    // 找到对应的书籍
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    
    // 四大名著不能取消缓存
    if (book.id.startsWith('default-')) {
      alert('四大名著不能取消缓存！');
      return;
    }
    
    // 检查书籍当前的缓存状态
    const isCurrentlyCached = favoriteBooks.some(fav => fav.id === bookId);
    
    if (isCurrentlyCached) {
      // 如果已缓存，取消缓存，变成白色爱心
      try {
        // 从用户收藏中移除
        removeFromFavorites(bookId);
        
        // 更新本地状态
        const updatedFavorites = favoriteBooks.filter(b => b.id !== bookId);
        setFavoriteBooks(updatedFavorites);
        
      } catch (error) {
        console.error('取消缓存失败:', error);
        alert('取消缓存失败:' + error.message);
      }
    } else {
      // 如果未缓存，进行缓存，变成红色爱心
      if (!book.isLocal && book.filePath) {
        // 远程书籍需要先下载内容
        fetch(book.filePath)
          .then(response => response.arrayBuffer())
          .then(data => {
            let bookContent;
            let isBase64 = false;
            
            if (book.format === 'txt') {
              // TXT文件特殊处理编码
              let text;
              try {
                // 使用TextDecoder的fallback选项处理未知字符
                const decoder = new TextDecoder('gbk', { fatal: false, ignoreBOM: true });
                text = decoder.decode(data);
              } catch (error) {
                console.error('GBK解码失败:', error);
                // 如果GBK解码失败，尝试使用utf-8
                text = new TextDecoder('utf-8', { fatal: false }).decode(data);
              }
              bookContent = text;
            } else {
              // 其他格式（如DOCX）转换为base64字符串
              const binaryString = Array.from(new Uint8Array(data))
                .map(byte => String.fromCharCode(byte))
                .join('');
              bookContent = btoa(binaryString);
              isBase64 = true;
            }
            
            // 直接使用原书籍的ID，不复制，只是添加缓存内容
            const cachedBook = {
              ...book,
              content: bookContent,
              isBase64: isBase64
            };
            
            // 添加到用户收藏
            addToFavorites(cachedBook);
            
            // 更新本地状态
            const updatedFavorites = [...favoriteBooks, cachedBook];
            setFavoriteBooks(updatedFavorites);
            
          })
          .catch(error => {
            console.error('书籍缓存失败:', error);
            alert('书籍缓存失败，请检查网络连接');
          });
      } else {
        // 本地书籍直接添加到用户收藏
        try {
          // 直接使用原书籍，不复制
          const cachedBook = {
            ...book
          };
          
          // 添加到用户收藏
          addToFavorites(cachedBook);
          
          // 更新本地状态
          const updatedFavorites = [...favoriteBooks, cachedBook];
          setFavoriteBooks(updatedFavorites);
          
        } catch (error) {
          console.error('缓存失败:', error);
          alert('缓存失败:' + error.message);
        }
      }
    }
  };

  return (
    <div 
      className={`min-h-screen p-4 transition-colors duration-300 ${theme === 'dark' ? 'dark' : ''}`} 
      style={{
        backgroundColor: currentTheme.backgroundColor,
        color: currentTheme.textColor,
      }}
    >
      <header className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold dark:text-white">网页阅读平台</h1>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600 dark:text-gray-300">
              欢迎，{user.username}
            </div>
            <button 
              onClick={logout}
              className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors text-sm"
            >
              退出登录
            </button>
            <ThemeToggle />
          </div>
        </div>
        
        {/* 链接直达区域 */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold mb-3 text-gray-700 dark:text-gray-300">链接直达</h2>
          
          {/* 小说类链接 */}
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">小说平台</h3>
            <div className="flex flex-wrap gap-3">
              <a 
                href="https://book.qq.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors text-sm"
              >
                <span>📚</span>
                <span>QQ阅读</span>
              </a>
              <a 
                href="https://fanqienovel.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-sm"
              >
                <span>🍅</span>
                <span>番茄小说</span>
              </a>
              <a 
                href="https://www.qidian.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors text-sm"
              >
                <span>🏆</span>
                <span>起点中文</span>
              </a>
              <a 
                href="https://www.qimao.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded hover:bg-purple-200 dark:hover:bg-purple-800 transition-colors text-sm"
              >
                <span>🐱</span>
                <span>七猫小说</span>
              </a>
            </div>
          </div>
          
          {/* 音乐类链接 */}
          <div>
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">音乐平台</h3>
            <div className="flex flex-wrap gap-3">
              <a 
                href="https://music.163.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 rounded hover:bg-orange-200 dark:hover:bg-orange-800 transition-colors text-sm"
              >
                <span>🎵</span>
                <span>网易云音乐</span>
              </a>
              <a 
                href="https://y.qq.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors text-sm"
              >
                <span>🎶</span>
                <span>QQ音乐</span>
              </a>
              <a 
                href="https://www.kugou.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-sm"
              >
                <span>🎧</span>
                <span>酷狗音乐</span>
              </a>
              <a 
                href="https://www.kuwo.cn/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors text-sm"
              >
                <span>🎼</span>
                <span>酷我音乐</span>
              </a>
            </div>
          </div>
          
          {/* 不同格式阅读 */}
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">不同格式阅读</h3>
            <div className="flex flex-wrap gap-3">
              <a 
                href="https://app.flowoss.com/zh-CN" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded hover:bg-purple-200 dark:hover:bg-purple-800 transition-colors text-sm"
              >
                <span>📖</span>
                <span>Flow (EPUB/ZIP)</span>
              </a>
              <a 
                href="https://smallpdf.com/cn/pdf-reader" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-sm"
              >
                <span>📄</span>
                <span>Smallpdf (PDF)</span>
              </a>
            </div>
          </div>
        </div>
      </header>
      
      <main>
        <section className="mb-12">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
            <h2 className="text-xl font-semibold dark:text-white">书籍搜索</h2>
            {/* 本地文件选择按钮 */}
            <label
              htmlFor="book-file-input"
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer inline-flex items-center"
            >
              📁 选择本地书籍
            </label>
            <input
        type="file"
        id="book-file-input"
        accept=".txt,.docx"
        className="hidden"
        onChange={(e) => handleFileSelect(e)}
      />
          </div>
          <SearchBar onSearch={handleSearch} placeholder="搜索书籍、作者..." />
          
          {books.length > 0 ? (
            <BookList 
              books={books} 
              onBookSelect={setSelectedBook} 
              onToggleCache={handleToggleCache}
              favoriteBooks={favoriteBooks}
            />
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-300">暂无书籍数据</p>
              <p className="text-sm text-gray-400 dark:text-gray-400 mt-2">请点击上方按钮添加本地书籍文件</p>
            </div>
          )}
        </section>
        
        <section className="mb-12">
          <MusicPlayer />
        </section>
      </main>
      
      {/* 书籍阅读器 */}
      <BookReader 
        book={selectedBook} 
        onClose={() => setSelectedBook(null)} 
      />
    </div>
  );
}

export default App;