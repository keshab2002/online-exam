const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFService {
  constructor() {
    // Create pdfs directory if it doesn't exist
    this.pdfDir = path.join(__dirname, '../pdfs');
    if (!fs.existsSync(this.pdfDir)) {
      fs.mkdirSync(this.pdfDir, { recursive: true });
    }
  }

  generateGradeCard(userData) {
    return new Promise((resolve, reject) => {
      try {
        const { name, email, score, questions, userAnswers, tabSwitchCount, timestamp } = userData;
        
        // Create unique filename
        const filename = `grade_card_${Date.now()}_${name.replace(/\s+/g, '_')}.pdf`;
        const filepath = path.join(this.pdfDir, filename);

        // Create PDF document
        const doc = new PDFDocument({ 
          size: 'A4',
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });

        // Pipe to file
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        // HEADER - Dark background effect with border
        doc.rect(0, 0, doc.page.width, 120).fill('#0f3460');
        
        // Title
        doc.fontSize(28)
           .fillColor('#4CAF50')
           .text('GRADE CARD', 50, 30, { align: 'center' });
        
        doc.fontSize(14)
           .fillColor('#e0e0e0')
           .text('Online Examination Portal', 50, 65, { align: 'center' });

        // Reset to black for body
        doc.fillColor('#000000');

        // STUDENT INFORMATION SECTION
        let yPosition = 150;
        
        doc.fontSize(16)
           .fillColor('#0f3460')
           .text('Student Information', 50, yPosition);
        
        yPosition += 25;
        doc.fontSize(11)
           .fillColor('#000000');

        // Info box
        doc.rect(50, yPosition, doc.page.width - 100, 80)
           .lineWidth(1)
           .stroke('#4CAF50');

        yPosition += 15;
        doc.text(`Name: ${name}`, 65, yPosition);
        yPosition += 20;
        doc.text(`Email: ${email}`, 65, yPosition);
        yPosition += 20;
        doc.text(`Date: ${new Date(timestamp).toLocaleString()}`, 65, yPosition);
        yPosition += 20;
        doc.text(`Tab Switches: ${tabSwitchCount}`, 65, yPosition);

        // SCORE SECTION
        yPosition += 40;
        doc.fontSize(16)
           .fillColor('#0f3460')
           .text('Final Score', 50, yPosition);

        yPosition += 25;
        doc.rect(50, yPosition, doc.page.width - 100, 60)
           .fillAndStroke('#4CAF50', '#4CAF50');

        doc.fontSize(32)
           .fillColor('#FFFFFF')
           .text(`${score} / 40`, 50, yPosition + 15, { 
             align: 'center',
             width: doc.page.width - 100
           });

        // DETAILED RESULTS SECTION
        yPosition += 90;
        doc.fontSize(16)
           .fillColor('#0f3460')
           .text('Detailed Results', 50, yPosition);

        yPosition += 25;

        // Table headers
        doc.fontSize(10)
           .fillColor('#FFFFFF');

        doc.rect(50, yPosition, doc.page.width - 100, 25)
           .fill('#0f3460');

        doc.text('Q#', 55, yPosition + 8, { width: 30 });
        doc.text('Question', 95, yPosition + 8, { width: 200 });
        doc.text('Correct', 305, yPosition + 8, { width: 80 });
        doc.text('Your Answer', 395, yPosition + 8, { width: 80 });
        doc.text('Points', 485, yPosition + 8, { width: 50 });

        yPosition += 25;

        // Table rows
        doc.fillColor('#000000');
        
        questions.forEach((q, index) => {
          // Check if we need a new page
          if (yPosition > doc.page.height - 100) {
            doc.addPage();
            yPosition = 50;
          }

          const userAnswer = userAnswers[index];
          const correctOption = q.options[q.correctAnswer];
          const userOption = userAnswer !== null ? q.options[userAnswer] : 'Not Attempted';
          
          let points = 0;
          let pointsColor = '#888888';
          
          if (userAnswer !== null) {
            if (userAnswer === q.correctAnswer) {
              points = 4;
              pointsColor = '#4CAF50';
            } else {
              points = -1;
              pointsColor = '#f44336';
            }
          }

          // Row background (alternating)
          if (index % 2 === 0) {
            doc.rect(50, yPosition, doc.page.width - 100, 60)
               .fill('#f5f5f5');
          }

          doc.fillColor('#000000')
             .fontSize(9);

          // Question number
          doc.text(`${index + 1}`, 55, yPosition + 5, { width: 30 });

          // Question text (truncated if too long)
          const questionText = q.question.length > 50 
            ? q.question.substring(0, 47) + '...' 
            : q.question;
          doc.text(questionText, 95, yPosition + 5, { width: 200 });

          // Correct answer
          const correctText = correctOption.length > 20
            ? correctOption.substring(0, 17) + '...'
            : correctOption;
          doc.fillColor('#4CAF50')
             .text(correctText, 305, yPosition + 5, { width: 80 });

          // User answer
          const userText = userOption.length > 20
            ? userOption.substring(0, 17) + '...'
            : userOption;
          doc.fillColor(userAnswer === null ? '#888888' : '#000000')
             .text(userText, 395, yPosition + 5, { width: 80 });

          // Points
          doc.fillColor(pointsColor)
             .fontSize(11)
             .text(points > 0 ? `+${points}` : points, 485, yPosition + 5, { width: 50 });

          yPosition += 60;
        });

        // FOOTER
        yPosition += 30;
        doc.fontSize(10)
           .fillColor('#888888')
           .text('This is an automatically generated grade card.', 50, yPosition, {
             align: 'center',
             width: doc.page.width - 100
           });

        // Finalize PDF
        doc.end();

        // Wait for file to be written
        stream.on('finish', () => {
          resolve({ filename, filepath });
        });

        stream.on('error', (error) => {
          reject(error);
        });

      } catch (error) {
        console.error('Error generating PDF:', error);
        reject(error);
      }
    });
  }

  // Optional: Clean up old PDFs (call this periodically)
  cleanupOldPDFs(maxAgeHours = 24) {
    const now = Date.now();
    const maxAge = maxAgeHours * 60 * 60 * 1000;

    fs.readdir(this.pdfDir, (err, files) => {
      if (err) return;

      files.forEach(file => {
        const filepath = path.join(this.pdfDir, file);
        fs.stat(filepath, (err, stats) => {
          if (err) return;

          if (now - stats.mtimeMs > maxAge) {
            fs.unlink(filepath, (err) => {
              if (err) console.error('Error deleting old PDF:', err);
            });
          }
        });
      });
    });
  }
}

module.exports = new PDFService();