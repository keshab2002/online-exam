const fileService = require('../services/fileService');
const pdfService = require('../services/pdfService');

class ExamController {
  async validateCode(req, res) {
    try {
      const { name, email, code } = req.body;

      if (!name || !email || !code) {
        return res.status(400).json({ 
          success: false, 
          message: 'All fields are required' 
        });
      }

      const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
      if (!gmailRegex.test(email)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Please use a valid Gmail address' 
        });
      }

      if (!/^\d{6}$/.test(code)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid code format' 
        });
      }

      const validation = await fileService.validateCode(code);

      if (!validation.isValid) {
        return res.status(403).json({ 
          success: false, 
          message: 'Invalid exam code' 
        });
      }

      if (validation.isUsed) {
        return res.status(403).json({ 
          success: false, 
          message: 'This code has already been used' 
        });
      }

      const markResult = await fileService.markCodeAsUsed(code);

      if (!markResult.success) {
        return res.status(409).json({ 
          success: false, 
          message: markResult.message 
        });
      }

      return res.json({ 
        success: true,
        message: 'Code validated successfully',
        sessionData: { name, email }
      });

    } catch (error) {
      console.error('Error in validateCode:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Server error. Please try again.' 
      });
    }
  }

  async getQuestions(req, res) {
    try {
      const questions = await fileService.getQuestionsForExam();
      return res.json({ success: true, questions });
    } catch (error) {
      console.error('Error in getQuestions:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to load questions' 
      });
    }
  }

  async submitExam(req, res) {
    try {
      const { name, email, answers, tabSwitchCount } = req.body;

      if (!name || !email || !Array.isArray(answers)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid submission data' 
        });
      }

      const questions = await fileService.getQuestionsWithAnswers();

      let score = 0;
      answers.forEach((answer, index) => {
        if (answer === null) {
          score += 0;
        } else if (answer === questions[index].correctAnswer) {
          score += 4;
        } else {
          score -= 1;
        }
      });

      const pdfResult = await pdfService.generateGradeCard({
        name,
        email,
        score,
        questions,
        userAnswers: answers,
        tabSwitchCount: tabSwitchCount || 0,
        timestamp: Date.now()
      });

      return res.json({ 
        success: true, 
        score,
        pdfFilename: pdfResult.filename,
        message: 'Exam submitted successfully' 
      });

    } catch (error) {
      console.error('Error in submitExam:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to submit exam. Please contact support.' 
      });
    }
  }
}

module.exports = new ExamController();