import React, { createContext, useState, useContext, useRef, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { loadAllMusicFromDB, saveMusicToDB, deleteMusicFromDB } from '../services/musicService';

const MusicContext = createContext();

// 默认音乐列表 - 使用相对路径，文件需放在public/music目录下
export const defaultMusicList = [
  {
    id: 'default-1',
    name: 'Time Stop',
    artist: 'BLACKDD、CYTEAM、PICK、知晏',
    url: '/music/Time Stop - BLACKDD、CYTEAM、PICK、知晏.flac',
    isDefault: true
  },
  {
    id: 'default-2',
    name: 'Summer (夏天)(PIANO VER.)',
    artist: '久石譲',
    url: '/music/Summer (夏天)(PIANO VER.) - 久石譲.flac',
    isDefault: true
  },
  {
    id: 'default-3',
    name: 'η',
    artist: 'α·Pav',
    url: '/music/η - α·Pav.mp3',
    isDefault: true
  },
  {
    id: 'default-4',
    name: 'あの夏へ (那个夏天)',
    artist: '久石譲',
    url: '/music/あの夏へ (那个夏天) - 久石譲.flac',
    isDefault: true
  },
  {
    id: 'default-5',
    name: 'Cornfield Chase (From Interstellar)',
    artist: 'London Music Works、The City of Prague Philharmonic Orchestra',
    url: '/music/Cornfield Chase (From Interstellar) - London Music Works、The City of Prague Philharmonic Orchestra.flac',
    isDefault: true
  },
  {
    id: 'default-6',
    name: '大鱼',
    artist: '至尊马甲',
    url: '/music/大鱼  - 至尊马甲.mp3',
    isDefault: true
  },
  {
    id: 'default-7',
    name: '枫 (钢琴版)(原唱 周杰伦)',
    artist: '贵族钢琴轻音乐',
    url: '/music/枫 (钢琴版)(原唱 周杰伦) - 贵族钢琴轻音乐.flac',
    isDefault: true
  },
  {
    id: 'default-8',
    name: '死在江南烟雨中 (伴奏)',
    artist: 'Mc梦柯',
    url: '/music/死在江南烟雨中 (伴奏) - Mc梦柯.mp3',
    isDefault: true
  },
  {
    id: 'default-9',
    name: '雨的印记 (钢琴版)',
    artist: '王雨笙',
    url: '/music/雨的印记 (钢琴版) - 王雨笙.mp3',
    isDefault: true
  },
  {
    id: 'default-10',
    name: '風の住む街 (风居住的街道)',
    artist: '矶村由纪子',
    url: '/music/風の住む街 (风居住的街道) - 矶村由纪子.flac',
    isDefault: true
  },
  {
    id: 'default-11',
    name: 'The Truth That You Leave (你离开的事实)',
    artist: 'Pianoboy高至豪',
    url: '/music/The Truth That You Leave (你离开的事实) - Pianoboy高至豪.flac',
    isDefault: true
  },
  {
    id: 'default-12',
    name: 'My Soul (我的灵魂)',
    artist: 'July',
    url: '/music/My Soul (我的灵魂) - July.flac',
    isDefault: true
  },
  {
    id: 'default-13',
    name: 'Daylight',
    artist: 'Seredris',
    url: '/music/Daylight - Seredris.flac',
    isDefault: true
  },
  {
    id: 'default-14',
    name: "it's 6pm but I miss u already.",
    artist: 'bbbluelee、Furyl、Siren',
    url: "/music/it's 6pm but I miss u already. - bbbluelee、Furyl、Siren.flac",
    isDefault: true
  },
  {
    id: 'default-15',
    name: 'ITS OKAY NOW (Explicit)',
    artist: 'TheReal FatBoi、TheReal Lil Kush',
    url: '/music/ITS OKAY NOW (Explicit) - TheReal FatBoi、TheReal Lil Kush.flac',
    isDefault: true
  }
];

export const MusicProvider = ({ children }) => {
  const { user, updateMusicList } = useAuth();
  const [playlist, setPlaylist] = useState([...defaultMusicList]);
  const [currentSong, setCurrentSong] = useState(playlist.length > 0 ? playlist[0] : null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [volume, setVolume] = useState(0.7); // 音量，默认70%
  const [currentTime, setCurrentTime] = useState(0); // 当前播放时间
  const [duration, setDuration] = useState(0); // 总时长
  const [playMode, setPlayMode] = useState('sequence'); // 播放模式：sequence（顺序播放）、repeat（单曲循环）、random（随机播放）
  const audioRef = useRef(null);

  // 初始加载音乐列表 - 合并默认音乐、用户音乐元数据和IndexedDB本地音乐
  useEffect(() => {
    const loadCompletePlaylist = async () => {
      if (!user) return;
      
      try {
        // 1. 先从IndexedDB加载当前用户的本地音乐（包含完整数据）
        const localMusicFromDB = await loadAllMusicFromDB(user.username);
        
        // 2. 创建基础播放列表（默认音乐）
        const completePlaylist = [...defaultMusicList];
        
        // 3. 添加用户音乐列表中的音乐（包含网络音乐和本地音乐元数据）
        const userMusicList = user.musicList || [];
        
        // 4. 创建映射，便于快速查找本地音乐数据
        const localMusicMap = new Map();
        localMusicFromDB.forEach(song => {
          const key = `${song.name}_${song.artist}`;
          localMusicMap.set(key, song);
        });
        
        // 5. 先添加本地音乐
        for (const userSong of userMusicList) {
          // 检查是否已存在相同名称和歌手的歌曲
          const songKey = `${userSong.name}_${userSong.artist}`;
          const isDuplicate = completePlaylist.some(song => 
            `${song.name}_${song.artist}` === songKey
          );
          
          if (!isDuplicate) {
            // 检查是否是本地音乐（没有url）
            if (userSong.isDefault === false && !userSong.url) {
              // 查找对应的完整本地音乐数据
              const fullLocalMusic = localMusicMap.get(songKey);
              if (fullLocalMusic) {
                completePlaylist.push(fullLocalMusic);
              } else {
                // 保留元数据，确保歌曲不丢失
                completePlaylist.push(userSong);
              }
            } else {
              // 网络音乐或其他类型，直接添加
              completePlaylist.push(userSong);
            }
          }
        }
        
        // 6. 只在播放列表确实变化时才更新状态，避免不必要的重新渲染
        if (completePlaylist.length !== playlist.length || 
            !completePlaylist.every((song, index) => 
              playlist[index] && 
              song.name === playlist[index].name && 
              song.artist === playlist[index].artist && 
              song.id === playlist[index].id
            )) {
          setPlaylist(completePlaylist);
        }
      } catch (error) {
        console.error('加载音乐列表失败:', error);
      }
    };
    
    loadCompletePlaylist();
  }, [user]); // 只依赖user，不依赖playlist，避免无限循环

  // 当播放列表变化时，保存用户音乐列表到用户数据
  useEffect(() => {
    if (!user) return;
    
    // 只保存非默认音乐，并且对于本地音乐（有data字段），只保存基本信息，不保存ArrayBuffer
    const userMusic = playlist.filter(song => !song.isDefault).map(song => {
      // 如果是本地音乐（有data字段），只保存基本信息
      if (song.data && !song.url) {
        return {
          id: song.id,
          name: song.name,
          artist: song.artist,
          fileType: song.fileType,
          isDefault: song.isDefault
          // 不保存data字段，因为ArrayBuffer无法序列化到localStorage
        };
      }
      return song;
    });
    
    // 去重：基于歌曲名和歌手组合
    const uniqueMusic = [];
    const seenSongs = new Set();
    
    userMusic.forEach(song => {
      // 创建唯一标识：歌曲名_歌手
      const songKey = `${song.name}_${song.artist}`;
      if (!seenSongs.has(songKey)) {
        seenSongs.add(songKey);
        uniqueMusic.push(song);
      }
    });
    
    // 只有当音乐列表与用户当前的音乐列表不同时，才保存到用户数据
    const currentUserMusic = user.musicList || [];
    
    // 优化比较逻辑，避免不必要的更新
    if (uniqueMusic.length !== currentUserMusic.length) {
      // 保存到用户数据
      updateMusicList(uniqueMusic);
    } else {
      // 检查内容是否相同
      let isSame = true;
      for (let i = 0; i < uniqueMusic.length; i++) {
        const uniqueSong = uniqueMusic[i];
        const currentSong = currentUserMusic[i];
        if (!currentSong || uniqueSong.name !== currentSong.name || uniqueSong.artist !== currentSong.artist) {
          isSame = false;
          break;
        }
      }
      
      if (!isSame) {
        updateMusicList(uniqueMusic);
      }
    }
  }, [playlist, user, updateMusicList]);

  // 初始化时不自动设置当前歌曲，保持为空，直到用户手动选择
  // 这样页面刷新时不会自动显示歌曲信息

  // 初始化音频事件监听
  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // 监听时间更新
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    // 监听音频加载完成
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    // 监听播放结束
    const handleEnded = () => {
      if (playMode === 'repeat') {
        // 单曲循环
        audio.currentTime = 0;
        audio.play().catch(error => {
          console.error('播放失败:', error);
          setIsPlaying(false);
        });
      } else {
        // 顺序播放或随机播放
        nextSong();
      }
    };

    // 监听音频错误
    const handleError = (error) => {
      console.error('音频播放错误:', error);
      setIsPlaying(false);
    };

    // 监听音频缓冲开始
    const handleWaiting = () => {
      console.log('音频缓冲中...');
      // 缓冲时不改变播放状态，保持isPlaying为true，让用户知道正在尝试播放
    };

    // 监听音频缓冲结束，继续播放
    const handleCanPlay = () => {
      console.log('音频可以播放了');
      if (isPlaying) {
        audio.play().catch(error => {
          console.error('播放失败:', error);
          setIsPlaying(false);
        });
      }
    };

    // 添加事件监听器
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);

    // 移除事件监听器
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
    };
  }, [currentSong, playMode, isPlaying]);

  // 监听音量变化
  React.useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // 监听用户状态变化，当用户退出登录时停止音乐播放
  React.useEffect(() => {
    if (!user && audioRef.current) {
      // 用户退出登录，停止音乐播放
      audioRef.current.pause();
      setIsPlaying(false);
      setCurrentSong(null);
      setCurrentTime(0);
      setDuration(0);
    }
  }, [user]);

  const playSong = (song) => {
    setCurrentSong(song);
    setIsPlaying(true);
    setCurrentTime(0); // 重置播放进度为0
    setDuration(0); // 重置总时长
    
    // 保存当前播放歌曲的ID到localStorage
    localStorage.setItem('lastPlayedSongId', song.id);
    
    if (audioRef.current) {
      let songUrl;
      
      // 处理不同格式的歌曲源
      if (song.url) {
        // URL格式（默认音乐）
        songUrl = song.url;
      } else if (song.data) {
        // ArrayBuffer格式（本地音乐）
        const blob = new Blob([song.data], { type: song.fileType || 'audio/mp3' });
        songUrl = URL.createObjectURL(blob);
      } else if (song.base64Content && song.fileType) {
        // 旧的base64格式（兼容原有数据）
        songUrl = `data:${song.fileType};base64,${song.base64Content}`;
      } else {
        console.error('播放失败: 歌曲数据不存在或格式错误');
        setIsPlaying(false);
        return;
      }
      
      // 先暂停当前播放，避免冲突
      const audioElement = audioRef.current;
      audioElement.pause();
      
      // 设置新的歌曲源
      audioElement.src = songUrl;
      
      // 使用canplaythrough事件，确保音频有足够的缓冲
      const handleCanPlayThrough = () => {
        console.log('音频已充分缓冲，可以流畅播放');
        audioElement.play().catch(error => {
          console.error('播放失败:', error);
          setIsPlaying(false);
        });
        // 移除事件监听器
        audioElement.removeEventListener('canplaythrough', handleCanPlayThrough);
      };
      
      // 添加canplaythrough事件监听器
      audioElement.addEventListener('canplaythrough', handleCanPlayThrough);
      
      // 加载音频
      audioElement.load();
    }
  };

  const pauseSong = () => {
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      pauseSong();
    } else if (currentSong) {
      setIsPlaying(true);
      audioRef.current.play().catch(error => {
        console.error('播放失败:', error);
        setIsPlaying(false);
      });
    }
  };

  const nextSong = () => {
    if (playlist.length > 0) {
      let nextIndex;
      if (playMode === 'random') {
        // 随机播放
        nextIndex = Math.floor(Math.random() * playlist.length);
      } else {
        // 顺序播放
        nextIndex = (currentIndex + 1) % playlist.length;
      }
      setCurrentIndex(nextIndex);
      playSong(playlist[nextIndex]);
    }
  };

  const prevSong = () => {
    if (playlist.length > 0) {
      let prevIndex;
      if (playMode === 'random') {
        // 随机播放
        prevIndex = Math.floor(Math.random() * playlist.length);
      } else {
        // 顺序播放
        prevIndex = (currentIndex - 1 + playlist.length) % playlist.length;
      }
      setCurrentIndex(prevIndex);
      playSong(playlist[prevIndex]);
    }
  };

  const addToPlaylist = async (song) => {
    // 检查歌曲是否已存在：基于歌曲名和歌手的组合
    const isDuplicate = playlist.some(item => 
      item.name === song.name && item.artist === song.artist
    );
    
    if (!isDuplicate) {
      // 如果是本地音乐（没有url），保存到IndexedDB
      if (song.data && !song.url && user?.username) {
        try {
          // 保存到IndexedDB时传递当前用户名
          await saveMusicToDB(song, user.username);
        } catch (error) {
          console.error('保存音乐到数据库失败:', error);
        }
      }
      setPlaylist(prev => [...prev, song]);
    }
  };

  const removeFromPlaylist = async (songId) => {
    // 只允许删除非默认音乐
    const songToRemove = playlist.find(song => song.id === songId);
    if (songToRemove && songToRemove.isDefault) {
      return; // 不能删除默认音乐
    }
    
    // 如果是本地音乐，从IndexedDB中删除
    if (songToRemove && songToRemove.data && !songToRemove.url && user?.username) {
      try {
        // 删除时传递当前用户名
        await deleteMusicFromDB(songId, user.username);
      } catch (error) {
        console.error('从数据库删除音乐失败:', error);
      }
    }
    
    const newPlaylist = playlist.filter(song => song.id !== songId);
    setPlaylist(newPlaylist);
    
    if (currentSong && currentSong.id === songId) {
      if (newPlaylist.length > 0) {
        const newIndex = Math.min(currentIndex, newPlaylist.length - 1);
        setCurrentIndex(newIndex);
        playSong(newPlaylist[newIndex]);
      } else {
        setCurrentSong(null);
        setIsPlaying(false);
      }
    }
  };

  // 清除播放列表 - 保留默认音乐
  const clearPlaylist = async () => {
    // 获取所有非默认音乐（需要从IndexedDB删除的音乐）
    const nonDefaultSongs = playlist.filter(song => !song.isDefault);
    
    // 从IndexedDB删除所有非默认本地音乐
    for (const song of nonDefaultSongs) {
      if (song.data && !song.url && user?.username) {
        try {
          // 删除时传递当前用户名
          await deleteMusicFromDB(song.id, user.username);
        } catch (error) {
          console.error('从数据库删除音乐失败:', error);
        }
      }
    }
    
    const defaultSongs = playlist.filter(song => song.isDefault);
    setPlaylist(defaultSongs);
    if (defaultSongs.length > 0) {
      playSong(defaultSongs[0]);
    } else {
      setCurrentSong(null);
      setIsPlaying(false);
    }
  };

  // 切换播放模式
  const togglePlayMode = () => {
    const modes = ['sequence', 'repeat', 'random'];
    const currentModeIndex = modes.indexOf(playMode);
    const nextModeIndex = (currentModeIndex + 1) % modes.length;
    setPlayMode(modes[nextModeIndex]);
  };

  // 设置音量
  const setAudioVolume = (newVolume) => {
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  // 设置播放进度
  const setAudioProgress = (progress) => {
    if (audioRef.current && currentSong && duration > 0) {
      const newTime = progress * duration;
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  return (
    <MusicContext.Provider
      value={{
        currentSong,
        isPlaying,
        playlist,
        volume,
        currentTime,
        duration,
        playMode,
        playSong,
        pauseSong,
        togglePlay,
        nextSong,
        prevSong,
        addToPlaylist,
        removeFromPlaylist,
        clearPlaylist,
        togglePlayMode,
        setAudioVolume,
        setAudioProgress,
      }}
    >
      {children}
      <audio ref={audioRef} />
    </MusicContext.Provider>
  );
};

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error('useMusic must be used within a MusicProvider');
  }
  return context;
};