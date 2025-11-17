const express = require('express');
const router = express.Router();
const path = require('path');
const examController = require('../controllers/exam.controller');

router.post('/validate-code', examController.validateCode);
router.get('/questions', examController.getQuestions);
router.post('/submit-exam', examController.submitExam);

router.get('/download-pdf/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filepath = path.join(__dirname, '../pdfs', filename);

    if (!require('fs').existsSync(filepath)) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    res.sendFile(filepath, (err) => {
      if (err) {
        console.error('Error sending PDF:', err);
        res.status(500).json({ success: false, message: 'Error downloading PDF' });
      }
    });
  } catch (error) {
    console.error('Error in download-pdf:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;