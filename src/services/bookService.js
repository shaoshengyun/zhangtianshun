// 解析书籍内容
export const parseBookContent = async (content, format) => {
  switch (format) {
    case 'txt':
      return parseTxtContent(content);
    case 'docx':
      return await parseDocxContent(content);
    default:
      return content.toString().split('\n');
  }
};

// 解析TXT格式
export const parseTxtContent = (content) => {
  return content.split('\n');
};

// 解析DOCX格式
import mammoth from 'mammoth';

export const parseDocxContent = async (content) => {
  try {
    // 使用mammoth解析DOCX
    const result = await mammoth.extractRawText({ arrayBuffer: content });
    const text = result.value;
    
    return text.split('\n');
  } catch (error) {
    console.error('DOCX解析失败:', error);
    return [`DOCX解析失败: ${error.message}`];
  }
};

// 获取文件格式
export const getFileFormat = (filename) => {
  return filename.split('.').pop().toLowerCase();
};

// 检查是否支持该格式
export const isSupportedFormat = (format) => {
  const supportedFormats = ['txt', 'docx'];
  return supportedFormats.includes(format.toLowerCase());
};