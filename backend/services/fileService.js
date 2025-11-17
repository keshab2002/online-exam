const fs = require('fs').promises;
const path = require('path');

class FileService {
  constructor() {
    this.dataPath = path.join(__dirname, '../data');
  }

  async readJSON(filename) {
    try {
      const filePath = path.join(this.dataPath, filename);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error(`Error reading ${filename}:`, error);
      throw new Error(`Failed to read ${filename}`);
    }
  }

  async writeJSON(filename, data) {
    try {
      const filePath = path.join(this.dataPath, filename);
      const tempPath = `${filePath}.tmp`;
      
      await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
      await fs.rename(tempPath, filePath);
      
      return true;
    } catch (error) {
      console.error(`Error writing ${filename}:`, error);
      throw new Error(`Failed to write ${filename}`);
    }
  }

  async validateCode(code) {
    const validCodes = await this.readJSON('valid_codes.json');
    const usedCodes = await this.readJSON('used_codes.json');

    const isValid = validCodes.codes.includes(code);
    const isUsed = usedCodes.codes.includes(code);

    return {
      isValid,
      isUsed,
      canUse: isValid && !isUsed
    };
  }

  async markCodeAsUsed(code) {
    try {
      const usedCodes = await this.readJSON('used_codes.json');
      
      if (usedCodes.codes.includes(code)) {
        return { success: false, message: 'Code already used by another user' };
      }

      usedCodes.codes.push(code);
      await this.writeJSON('used_codes.json', usedCodes);
      
      return { success: true };
    } catch (error) {
      console.error('Error marking code as used:', error);
      throw error;
    }
  }

  async getQuestionsForExam() {
    const data = await this.readJSON('questions.json');
    return data.questions.map(q => ({
      id: q.id,
      question: q.question,
      options: q.options
    }));
  }

  async getQuestionsWithAnswers() {
    const data = await this.readJSON('questions.json');
    return data.questions;
  }
}

module.exports = new FileService();