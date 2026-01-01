// 音乐服务模块

// IndexedDB配置
const DB_NAME = 'MusicDB';
const DB_VERSION = 1;
const STORE_NAME = 'music';

// 打开IndexedDB连接
const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      // 创建设备表，使用id作为主键
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    
    request.onsuccess = (e) => {
      resolve(e.target.result);
    };
    
    request.onerror = (e) => {
      console.error('IndexedDB打开失败:', e.target.error);
      reject(e.target.error);
    };
  });
};

// 保存音乐到IndexedDB
export const saveMusicToDB = async (song, username) => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    // 添加用户名标识
    await store.put({ ...song, username });
    db.close();
    return true;
  } catch (error) {
    console.error('保存音乐到IndexedDB失败:', error);
    throw new Error('保存音乐失败，请重试');
  }
};

// 从IndexedDB加载所有音乐
export const loadAllMusicFromDB = async (username) => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        db.close();
        // 只返回当前用户的音乐
        const userMusic = (request.result || []).filter(song => song.username === username);
        resolve(userMusic);
      };
      
      request.onerror = (e) => {
        db.close();
        reject(e.target.error);
      };
    });
  } catch (error) {
    console.error('从IndexedDB加载音乐失败:', error);
    return [];
  }
};

// 从IndexedDB删除音乐
export const deleteMusicFromDB = async (songId, username) => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    
    // 先获取所有音乐，找到匹配的歌曲（匹配ID和用户名）
    const allMusic = await new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = (e) => reject(e.target.error);
    });
    
    // 找到要删除的歌曲
    const songToDelete = allMusic.find(song => song.id === songId && song.username === username);
    if (songToDelete) {
      await store.delete(songId);
    }
    
    db.close();
    return true;
  } catch (error) {
    console.error('从IndexedDB删除音乐失败:', error);
    throw new Error('删除音乐失败，请重试');
  }
};

// 处理本地音乐文件，尝试从文件名中分离歌曲名和歌手
export const processLocalMusicFiles = (files) => {
  // 转换为Promise数组，因为我们需要异步读取文件内容
  const filePromises = files.map(file => {
    return new Promise((resolve, reject) => {
      // 检查文件类型
      const validTypes = ['audio/mpeg', 'audio/flac', 'audio/mp3', 'audio/x-mpeg', 'audio/x-flac'];
      if (!validTypes.includes(file.type)) {
        reject(new Error('当前仅支持MP3和FLAC格式的音乐文件'));
        return;
      }
      
      const fileName = file.name.replace(/\.(mp3|flac)$/i, '');
      let name = fileName;
      let artist = '未知歌手';
      
      // 尝试解析多种格式：
      // 1. 歌曲名 - 歌手（英文破折号）
      // 2. 歌曲名 — 歌手（中文破折号）
      // 3. 歌曲名-歌手（无空格）
      const songArtistMatch = fileName.match(/^(.+)\s*[-—]\s*(.+)$/);
      if (songArtistMatch) {
        name = songArtistMatch[1].trim();
        artist = songArtistMatch[2].trim();
      }
      
      // 读取文件内容为ArrayBuffer（更适合存储大文件）
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const arrayBuffer = e.target.result;
          resolve({
            id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name,
            artist,
            data: arrayBuffer, // 存储ArrayBuffer而非base64
            fileType: file.type,
            isDefault: false
          });
        } catch (error) {
          reject(new Error('文件解析失败，请确保文件格式正确'));
        }
      };
      reader.onerror = (error) => {
        reject(new Error('文件读取失败，请重试'));
      };
      // 以ArrayBuffer形式读取文件，更适合大文件
      reader.readAsArrayBuffer(file);
    });
  });
  
  return Promise.all(filePromises);
};
