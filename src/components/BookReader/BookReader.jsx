import React, { useState, useMemo, useEffect, useRef } from 'react';
import { parseBookContent } from '../../services/bookService';

// 使用React.memo优化组件，避免不必要的重新渲染
const BookReader = React.memo(({ book, onClose }) => {
  if (!book) {
    return null;
  }

  const [currentPage, setCurrentPage] = useState(0);
  const [contentLines, setContentLines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasShownResumePrompt, setHasShownResumePrompt] = useState(false);
  // 添加缺失的状态变量
  const [showTableOfContents, setShowTableOfContents] = useState(false);
  const [tableOfContents, setTableOfContents] = useState([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(-1);
  
  // 添加缺失的ref变量
  const tocItemRefs = useRef([]);
  const tocContainerRef = useRef(null);
  const pageBoundaries = useRef([]);
  
  // 保存阅读进度
  const saveReadingProgress = () => {
    if (!book) return;
    
    try {
      const readingProgress = {
        bookId: book.id,
        currentPage: currentPage,
        lastReadTime: new Date().toISOString()
      };
      localStorage.setItem(`readingProgress_${book.id}`, JSON.stringify(readingProgress));
      console.log('阅读进度已保存:', readingProgress);
    } catch (error) {
      console.error('保存阅读进度失败:', error);
    }
  };
  
  // 加载阅读进度
  const loadReadingProgress = () => {
    if (!book) return null;
    
    try {
      const savedProgress = localStorage.getItem(`readingProgress_${book.id}`);
      if (savedProgress) {
        return JSON.parse(savedProgress);
      }
    } catch (error) {
      console.error('加载阅读进度失败:', error);
    }
    return null;
  };
  

  
  // 加载书籍内容
  useEffect(() => {
    const loadBookContent = async () => {
      if (book && !book.content && !book.isLocal && book.filePath) {
        // 加载远程文件
        setLoading(true);
        try {
          const response = await fetch(book.filePath);
          const data = await response.arrayBuffer();
          
          let contentLines;
          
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
            contentLines = text.split('\n');
          } else {
            // 其他格式直接使用parseBookContent处理
            contentLines = await parseBookContent(data, book.format);
          }
          
          setContentLines(contentLines);
        } catch (error) {
          console.error('加载书籍失败:', error);
          setContentLines([`加载书籍失败: ${error.message}`]);
        } finally {
          setLoading(false);
          setHasShownResumePrompt(false);
        }
      } else if (book && book.content) {
        // 使用本地文件内容
        setLoading(true);
        try {
          let contentLines;
          
          if (book.isBase64 && book.format !== 'txt') {
            // 如果是base64编码的内容且不是txt，转换为ArrayBuffer
            // 从base64字符串转换为二进制字符串
            const binaryString = atob(book.content);
            // 创建Uint8Array
            const uint8Array = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              uint8Array[i] = binaryString.charCodeAt(i);
            }
            // 转换为ArrayBuffer
            const arrayBuffer = uint8Array.buffer;
            contentLines = await parseBookContent(arrayBuffer, book.format);
          } else {
            // TXT文件直接处理
            contentLines = book.content.split('\n');
          }
          
          setContentLines(contentLines);
        } catch (error) {
          console.error('加载书籍失败:', error);
          setContentLines([`加载书籍失败: ${error.message}`]);
        } finally {
          setLoading(false);
          setHasShownResumePrompt(false);
        }
      }
    };
    
    loadBookContent();
    // 初始设置为第一页
    setCurrentPage(0);
  }, [book]);
  
  // 从头开始阅读
  const startFromBeginning = () => {
    console.log('用户点击了从头开始，跳转到第一页');
    setCurrentPage(0);
    // 清除之前的阅读进度
    localStorage.removeItem(`readingProgress_${book.id}`);
    // 保存当前进度为第一页
    const newProgress = {
      bookId: book.id,
      currentPage: 0,
      lastReadTime: new Date().toISOString()
    };
    localStorage.setItem(`readingProgress_${book.id}`, JSON.stringify(newProgress));
  };
  
  // 当书籍内容加载完成后，默认恢复阅读进度
  useEffect(() => {
    if (contentLines.length > 0 && !loading) {
      const savedProgress = loadReadingProgress();
      if (savedProgress) {
        // 默认恢复阅读进度
        console.log('自动恢复阅读进度，跳转到第', savedProgress.currentPage + 1, '页');
        setCurrentPage(savedProgress.currentPage);
      } else {
        // 如果没有保存的进度，设置为第一页
        setCurrentPage(0);
      }
      setHasShownResumePrompt(true);
    }
  }, [contentLines, loading]);
  
  // 当页面变化时，延迟保存阅读进度，减少localStorage操作频率
  useEffect(() => {
    if (contentLines.length > 0) {
      const timer = setTimeout(() => {
        saveReadingProgress();
      }, 1000); // 延迟1秒保存，避免频繁操作localStorage
      
      return () => clearTimeout(timer);
    }
  }, [currentPage, contentLines, book]);
  
  // 每页显示的行数
  const linesPerPage = 20;
  
  // 当前页的内容（简化计算，直接基于当前页号计算，不考虑章节划分）
  const currentPageContent = useMemo(() => {
    const startIndex = currentPage * linesPerPage;
    const endIndex = Math.min(startIndex + linesPerPage, contentLines.length);
    return contentLines.slice(startIndex, endIndex);
  }, [currentPage, contentLines, linesPerPage]);
  
  // 识别章节标题 - 优化版（带去重）
  const identifyChapters = (lines) => {
    // 简化后的章节标题正则表达式模式
    const chapterPatterns = [
      // 楔子
      /^楔子[\s、:：-]*(.*)$/i,
      // 卷+章节格式
      /^(?:[上下中]卷|卷[零一二三四五六七八九十百千万\d]+)\s+(第[零一二三四五六七八九十百千万]+[章节卷回]|第\d+[章节卷回])[\s、:：-]*(.+)$/i,
      // 第X章/第X回等主要格式
      /^(第[零一二三四五六七八九十百千万]+[章节卷回]|第\d+[章节卷回])[\s、:：-]*(.+)$/i,
      // 数字序号格式：1. XXXX, 61.debt等格式
      /^\d+\..*$/,
      // 汉字序号格式
      /^[一二三四五六七八九十百千万]+[\s、:：-]*(.+)$/,
      /^[（(][一二三四五六七八九十百千万]+[）)][\s、:：-]*(.+)$/,
      // 括号数字格式
      /^\d+[)）][\s、:：-]*(.+)$/,
      // 其他格式
      /^[A-Z][.、:：-]*(.+)$/i,
      /^\s*[\[【].*[\]】]\s*$/,
      /^[章节][第零一二三四五六七八九十百千万\d]+.+$/i
    ];
    
    // 简化的上下文检查函数
    const isChapterTitleContext = (trimmedLine, index, lines) => {
      // 明确的章节格式或数字序号格式直接返回true
      if (/^(?:第|卷|楔子)[\s\S]+[章节卷回]/.test(trimmedLine) || /^\d+\./.test(trimmedLine)) {
        return true;
      }
      
      // 行长度和标点检查
      if (trimmedLine.length > 80) return false;
      const punctuationCount = (trimmedLine.match(/[，。；：,.!?]/g) || []).length;
      if (punctuationCount > 4) return false;
      
      // 前后空行检查
      const hasPrevEmptyLine = index === 0 || !lines[index - 1].trim();
      const hasNextEmptyLine = index === lines.length - 1 || !lines[index + 1].trim();
      
      return hasPrevEmptyLine || hasNextEmptyLine;
    };
    
    const tableOfContents = [];
    const chapterTitles = new Set(); // 用于去重的Set
    
    lines.forEach((line, index) => {
      let trimmedLine = line.trim();
      if (!trimmedLine) return;
      
      // 过滤元数据行
      if (/.*[著作者]/.test(trimmedLine) || /^\[.*\/.*\]$/.test(trimmedLine)) {
        return;
      }
      
      // 处理"正文"前缀
      if (/^\s*正文/.test(trimmedLine)) {
        const contentAfterZhengwen = trimmedLine.replace(/^\s*正文\s*/, '');
        if (!contentAfterZhengwen) return;
        trimmedLine = contentAfterZhengwen;
      }
      
      // 检查章节模式
      for (const pattern of chapterPatterns) {
        if (pattern.test(trimmedLine) && isChapterTitleContext(trimmedLine, index, lines)) {
          // 去重：检查章节标题是否已经存在
          if (!chapterTitles.has(trimmedLine)) {
            chapterTitles.add(trimmedLine);
            tableOfContents.push({
              title: trimmedLine,
              lineIndex: index
            });
          }
          break;
        }
      }
    });
    
    return tableOfContents;
  };
  
  // 计算总页数
  const totalPages = useMemo(() => {
    return Math.ceil(contentLines.length / linesPerPage);
  }, [contentLines, linesPerPage]);
  
  // 当书籍内容加载完成后，自动生成目录
  useEffect(() => {
    if (contentLines.length > 0 && !loading) {
      console.log('=== 开始章节识别 ===');
      console.log('内容总行数:', contentLines.length);
      console.log('前30行内容:', contentLines.slice(0, 30));
      
      const toc = identifyChapters(contentLines);
      setTableOfContents(toc);
      
      console.log('章节识别完成，共识别到', toc.length, '个章节');
      console.log('识别到的章节列表:', toc);
      console.log('=== 章节识别结束 ===');
    }
  }, [contentLines, loading]);
  
  // 重置tocItemRefs数组，确保它与tableOfContents同步
  useEffect(() => {
    tocItemRefs.current = [];
  }, [tableOfContents]);
  
  // 当当前章节或目录显示状态变化时，自动滚动目录到当前章节位置
  useEffect(() => {
    // 只有当目录显示时才进行滚动定位
    if (!showTableOfContents || currentChapterIndex < 0) return;
    
    const currentItem = tocItemRefs.current[currentChapterIndex];
    const container = tocContainerRef.current;
    
    if (currentItem && container) {
      // 使用requestAnimationFrame优化滚动性能
      requestAnimationFrame(() => {
        currentItem.scrollIntoView({
          block: 'center', // 将当前章节滚动到容器中间
          inline: 'nearest',
          behavior: 'smooth'
        });
      });
    }
  }, [currentChapterIndex, showTableOfContents]);
  
  // 当页面变化时，自动识别当前章节
  useEffect(() => {
    if (tableOfContents.length === 0) return;
    
    // 计算当前页面的起始和结束行索引
    const startLineIndex = currentPage * linesPerPage;
    const endLineIndex = Math.min(startLineIndex + linesPerPage, contentLines.length - 1);
    
    // 查找当前页面包含的章节
    let currentChapter = -1;
    for (let i = tableOfContents.length - 1; i >= 0; i--) {
      if (tableOfContents[i].lineIndex <= startLineIndex) {
        currentChapter = i;
        break;
      }
    }
    
    setCurrentChapterIndex(currentChapter);
  }, [currentPage, tableOfContents, contentLines, linesPerPage]);
  
  // 上一页
  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };
  
  // 下一页
  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };
  
  // 跳转到指定章节
  const handleJumpToChapter = (lineIndex) => {
    // 直接计算章节所在的页码
    const targetPage = Math.floor(lineIndex / linesPerPage);
    setCurrentPage(targetPage);
    setShowTableOfContents(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 overflow-y-auto">
      <div className="max-w-4xl mx-auto my-8 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-xl">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold mb-2 dark:text-white">{book.title}</h2>
            <p className="text-gray-600 dark:text-gray-300">作者：{book.author}</p>
          </div>
          <div className="flex gap-2">
            {/* 从头开始阅读按钮 */}
            <button
              onClick={startFromBeginning}
              className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
              title="从头开始阅读"
            >
              🔄 从头开始
            </button>
            {/* 目录按钮 */}
            <button
              onClick={() => setShowTableOfContents(!showTableOfContents)}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              📑 目录
            </button>
            {/* 关闭按钮 */}
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
            >
              ×
            </button>
          </div>
        </div>
        
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="text-lg text-gray-500 dark:text-gray-400">加载中...</div>
          </div>
        ) : (
          <>
            {/* 目录面板 */}
            {showTableOfContents && (
              <div className="mb-6 bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                <h3 className="text-lg font-semibold mb-3 dark:text-white">目录</h3>
                <div ref={tocContainerRef} className="max-h-40 overflow-y-auto">
                  {tableOfContents.length > 0 ? (
                    <ul className="space-y-2">
                      {tableOfContents.map((item, index) => {
                        // 检查当前章节是否为正在阅读的章节
                        const isCurrentChapter = index === currentChapterIndex;
                        return (
                          <li key={index} ref={(el) => tocItemRefs.current[index] = el}>
                            <button
                              onClick={() => handleJumpToChapter(item.lineIndex)}
                              className={`text-left w-full px-2 py-1 rounded transition-colors ${isCurrentChapter ? 'bg-blue-200 dark:bg-blue-700 text-blue-800 dark:text-blue-200 font-semibold' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                            >
                              {item.title}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-gray-500 dark:text-gray-400">未识别到章节</p>
                  )}
                </div>
              </div>
            )}
            
            <div className="border-t pt-6">
              {/* 页码信息 */}
              <div className="flex justify-between items-center mb-4">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  第 {currentPage + 1} / {totalPages} 页
                </div>
              </div>
              
              {/* 书籍内容 */}
              <div className="prose dark:prose-invert max-w-none mb-6">
                {currentPageContent.map((line, index) => (
                  <p key={index} className="mb-2">
                    {line || <br />}
                  </p>
                ))}
                
                {/* 章节结束标记 */}
                {currentPage < totalPages - 1 && (
                  <div className="text-center my-4 text-gray-500 dark:text-gray-400 italic">
                    —— 第 {currentPage + 1} 页 ——
                  </div>
                )}
              </div>
              
              {/* 翻页控制 */}
              <div className="flex justify-between items-center">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage === 0}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ◀ 上一页
                </button>
                
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {currentPage + 1} / {totalPages}
                </div>
                
                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages - 1}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  下一页 ▶
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
});

export default BookReader;