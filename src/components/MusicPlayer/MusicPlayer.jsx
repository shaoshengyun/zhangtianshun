import React, { useState, useEffect, useRef } from 'react';
import { useMusic } from '../../contexts/MusicContext';
import { useTheme } from '../../contexts/ThemeContext';
import { processLocalMusicFiles } from '../../services/musicService';

// 格式化时间（秒转分:秒）
const formatTime = (seconds) => {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const MusicPlayer = () => {
  const {
    currentSong,
    isPlaying,
    togglePlay,
    nextSong,
    prevSong,
    playSong,
    playlist, 
    addToPlaylist,
    removeFromPlaylist,
    clearPlaylist,
    volume,
    setAudioVolume,
    currentTime,
    duration,
    playMode,
    togglePlayMode,
    setAudioProgress
  } = useMusic();

  // 播放器可见性状态
  const [isVisible, setIsVisible] = useState(true);
  // 播放列表展开状态
  const [showPlaylist, setShowPlaylist] = useState(false);
  // 隐藏定时器引用
  const hideTimeoutRef = useRef(null);
  // 播放器容器引用
  const playerRef = useRef(null);

  // 处理本地文件选择
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    try {
      const processedSongs = await processLocalMusicFiles(files);
      processedSongs.forEach(song => addToPlaylist(song));
      // 如果当前没有播放歌曲，自动播放第一首
      if (!currentSong && processedSongs.length > 0) {
        playSong(processedSongs[0]);
      }
    } catch (error) {
      console.error('处理本地音乐文件失败:', error);
      // 显示详细的错误信息给用户
      alert(`处理本地音乐文件失败: ${error.message}`);
    }
  };

  const { currentTheme, theme } = useTheme();

  // 根据不同主题设置音乐播放器背景色
  const getPlayerBackgroundColor = () => {
    switch (theme) {
      case 'dark':
        return 'rgba(45, 45, 55, 0.95)'; // 深色主题下的深灰背景
      case 'bark':
        return 'rgba(220, 205, 185, 0.95)'; // 树皮色主题下的米色背景
      case 'warm':
        return 'rgba(235, 225, 210, 0.95)'; // 温暖主题下的浅棕背景
      case 'forest':
        return 'rgba(215, 235, 215, 0.95)'; // 森林主题下的浅绿背景
      default:
        return 'rgba(250, 250, 255, 0.95)'; // 默认主题下的浅蓝背景
    }
  };

  // 显示播放器并设置延迟隐藏
  const showPlayer = () => {
    setIsVisible(true);
    // 清除之前的延迟定时器
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
  };

  // 设置延迟隐藏播放器
  const hidePlayerAfterDelay = () => {
    // 清除之前的延迟定时器
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    // 3秒后隐藏播放器
    hideTimeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 3000);
  };

  // 手动切换播放器可见性
  const togglePlayerVisibility = () => {
    setIsVisible(!isVisible);
    // 清除之前的延迟定时器
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    // 如果手动显示播放器，不立即设置延迟
    if (!isVisible) {
      // 不设置自动隐藏，让用户手动控制
    }
  };

  // 监听鼠标位置，控制播放器可见性
  useEffect(() => {
    // 防抖处理，减少事件处理频率
    let timeout;
    const handleMouseMove = (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const windowHeight = window.innerHeight;
        const mouseY = e.clientY;
        const mouseX = e.clientX;
        const bottomThreshold = 100; // 距离底部100px时显示
        // 检测鼠标是否在底部区域
        const isNearBottom = mouseY > windowHeight - bottomThreshold;

        // 检测鼠标是否在播放器上
        let isMouseOverPlayer = false;
        if (playerRef.current) {
          const rect = playerRef.current.getBoundingClientRect();
          isMouseOverPlayer = mouseX >= rect.left && mouseX <= rect.right &&
                             mouseY >= rect.top && mouseY <= rect.bottom;
        }

        // 如果鼠标在底部区域或播放器上，显示播放器
        if (isNearBottom || isMouseOverPlayer) {
          setIsVisible(true);
        }
        // 如果鼠标不在底部区域也不在播放器上，且播放器当前可见，设置延迟隐藏
        else if (isVisible) {
          hidePlayerAfterDelay();
        }
      }, 100); // 100ms防抖，减少计算频率
    };

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
      // 清除定时器
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, [isVisible]);

  // 处理播放器交互，防止自动隐藏
  const handleInteraction = () => {
    showPlayer();
  };

  return (
    <>
      {/* 播放器主体 */}
      <div
        ref={playerRef}
        className="fixed bottom-0 left-0 right-0 shadow-lg p-3 z-40 transition-all duration-200 ease-in-out transform"
        // 添加交互事件监听
        onMouseEnter={handleInteraction}
        style={{
          backgroundColor: getPlayerBackgroundColor(),
          color: currentTheme.textColor,
          backdropFilter: 'blur(10px)',
          borderTop: `1px solid ${theme === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)'}`,
          boxShadow: '0 -2px 15px rgba(0, 0, 0, 0.15)',
          // 当isVisible为true时显示播放器，手动控制优先级高于自动播放状态
          transform: isVisible ? 'translateY(0)' : 'translateY(100%)',
          maxHeight: '60vh',
          overflow: 'hidden'
        }}
      >
        <div className="max-w-7xl mx-auto">
          {/* 顶部控制栏 */}
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2">
              {/* 本地文件选择按钮 */}
              <label
                htmlFor="file-input"
                className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer text-sm inline-flex items-center"
                onClick={handleInteraction}
              >
                📁 选择本地文件
              </label>
              <input
                type="file"
                id="file-input"
                accept=".mp3,.flac"
                multiple
                className="hidden"
                onChange={handleFileSelect}
                onClick={handleInteraction}
              />
            </div>
            <div className="flex items-center gap-2">
              {/* 播放列表切换 */}
              <button
                onClick={() => {
                  handleInteraction();
                  setShowPlaylist(!showPlaylist);
                }}
                className="px-2 py-1 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center gap-1"
                title={showPlaylist ? '隐藏播放列表' : '显示播放列表'}
              >
                📋 <span>{playlist.length}</span>
              </button>
              {/* 播放器显示/隐藏切换 */}
              <button
                onClick={togglePlayerVisibility}
                className="px-2 py-1 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center gap-1"
                title={isVisible ? '隐藏播放器' : '显示播放器'}
              >
                {isVisible ? '⬇️' : '⬆️'}
              </button>
            </div>
          </div>

          {/* 当前播放信息和进度条 */}
          {currentSong && (
            <div className="mb-2">
              <div className="mb-1">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold truncate">{currentSong.name}</h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 truncate">{currentSong.artist}</p>
                </div>
              </div>

              {/* 进度条 */}
              <div className="mt-1">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
                <div
                  className="w-full bg-gray-300 dark:bg-gray-600 rounded-full h-1.5 cursor-pointer relative"
                  onClick={(e) => {
                    handleInteraction();
                    const rect = e.currentTarget.getBoundingClientRect();
                    const progress = (e.clientX - rect.left) / rect.width;
                    setAudioProgress(progress);
                  }}
                >
                  {/* 播放进度 */}
                  <div
                    className="bg-blue-500 h-1.5 rounded-full transition-all duration-100 ease-out"
                    style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {/* 播放控制按钮 */}
          <div className="flex justify-between items-center">
            {/* 播放模式切换 */}
            <button
              onClick={() => {
                handleInteraction();
                togglePlayMode();
              }}
              className="px-2 py-1 text-sm rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              title={
                playMode === 'sequence' ? '顺序播放' :
                playMode === 'repeat' ? '单曲循环' : '随机播放'
              }
            >
              {playMode === 'sequence' ? '🔁' :
               playMode === 'repeat' ? '🔂' : '🎲'}
            </button>

            {/* 播放控制 */}
            <div className="flex items-center gap-4">
              {/* 上一首 */}
              <button
                onClick={() => {
                  handleInteraction();
                  prevSong();
                }}
                className="text-2xl hover:text-blue-500 transition-colors"
                title="上一首"
              >
                ⏮️
              </button>

              {/* 播放/暂停 */}
              <button
                onClick={() => {
                  handleInteraction();
                  togglePlay();
                }}
                className="text-3xl hover:text-blue-500 transition-colors"
                title={isPlaying ? '暂停' : '播放'}
              >
                {isPlaying ? '⏸️' : '▶️'}
              </button>

              {/* 下一首 */}
              <button
                onClick={() => {
                  handleInteraction();
                  nextSong();
                }}
                className="text-2xl hover:text-blue-500 transition-colors"
                title="下一首"
              >
                ⏭️
              </button>
            </div>

            {/* 音量控制 */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  handleInteraction();
                  setAudioVolume(volume === 0 ? 0.5 : 0);
                }}
                className="text-sm hover:text-blue-500 transition-colors"
                title={volume === 0 ? '静音' : '取消静音'}
              >
                {volume === 0 ? '🔇' : '🔊'}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => {
                  handleInteraction();
                  setAudioVolume(parseFloat(e.target.value));
                }}
                className="w-16 h-1 bg-gray-300 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
                onClick={handleInteraction}
              />
            </div>
          </div>

          {/* 播放列表 */}
          {showPlaylist && (
            <div
              className="mt-3 max-h-48 overflow-y-auto bg-white dark:bg-gray-800 rounded-md shadow-inner"
              style={{
                border: `1px solid ${theme === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)'}`,
                maxHeight: '40vh'
              }}
              onMouseEnter={handleInteraction}
            >
              {/* 默认音乐分组 */}
              {playlist.some(song => song.isDefault) && (
                <>
                  <div className="p-2 bg-gray-100 dark:bg-gray-700 font-semibold text-sm text-gray-700 dark:text-gray-300">
                    默认音乐
                  </div>
                  {playlist
                    .filter(song => song.isDefault)
                    .map((song, index) => (
                      <div
                        key={song.id}
                        className={`flex justify-between items-center p-2 ${currentSong?.id === song.id ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                      >
                        <div className="flex items-center cursor-pointer" onClick={() => {
                          handleInteraction();
                          playSong(song);
                        }}>
                          <span className="mr-2 font-medium text-xs">🎵</span>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{song.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{song.artist}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            handleInteraction();
                            removeFromPlaylist(song.id);
                          }}
                          className="text-gray-400 cursor-not-allowed ml-2 text-sm"
                          title="默认音乐不能删除"
                          disabled
                        >
                          ×
                        </button>
                      </div>
                    ))}
                </>
              )}
              
              {/* 本地音乐分组 */}
              {playlist.some(song => !song.isDefault) && (
                <>
                  <div className="p-2 bg-gray-100 dark:bg-gray-700 font-semibold text-sm text-gray-700 dark:text-gray-300">
                    本地音乐
                  </div>
                  {playlist
                    .filter(song => !song.isDefault)
                    .map((song, index) => (
                      <div
                        key={song.id}
                        className={`flex justify-between items-center p-2 ${currentSong?.id === song.id ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                      >
                        <div className="flex items-center cursor-pointer" onClick={() => {
                          handleInteraction();
                          playSong(song);
                        }}>
                          <span className="mr-2 font-medium text-xs">📁</span>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{song.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{song.artist}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            handleInteraction();
                            removeFromPlaylist(song.id);
                          }}
                          className="text-red-500 hover:text-red-700 transition-colors ml-2 text-sm"
                          title="从播放列表移除"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 隐藏时的特殊控件 */}
      {!isVisible && (
        <div
          className="fixed bottom-4 right-4 z-50 cursor-pointer transition-all duration-300 ease-in-out"
          onClick={() => setIsVisible(true)}
          title="显示音乐播放器"
        >
          {/* 特殊的圆形音乐图标，带有动画效果 */}
          <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 ease-in-out animate-bounce">
            <span className="text-white text-2xl">🎵</span>
          </div>
        </div>
      )}
    </>
  );
};

export default MusicPlayer;