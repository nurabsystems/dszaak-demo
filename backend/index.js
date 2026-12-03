require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const xlsx = require('xlsx');
const nerdamer = require('nerdamer');
const fs = require('fs');

const app = express();

app.use(cors());
app.use(express.json());

// --- MONGODB CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch((err) => console.error('❌ MongoDB Connection Error:', err));

// --- DATABASE MODEL ---
const QuestionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  correctAnswer: { type: String, required: true },
  difficulty: { type: String, default: 'Easy' },
  topic: { type: String, default: 'General' }
});
const Question = mongoose.model('Question', QuestionSchema);

// --- MULTER SETUP ---
// Setup multer to store file temporarily in memory
const storage = multer.memoryStorage();
const upload = multer({ storage: multer.memoryStorage() });

// --- ROUTES ---

// 1. UPLOAD EXCEL ENDPOINT
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    let validCount = 0;
    let flaggedCount = 0;

    for (const row of data) {
      // Flag missing data
      if (!row.Question || !row.CorrectAnswer) {
        flaggedCount++;
        console.log(`⚠️ Flagged row (missing data):`, row);
        continue; 
      }

      await Question.create({
        questionText: row.Question,
        correctAnswer: row.CorrectAnswer,
        difficulty: row.Difficulty || 'Easy',
        topic: row.Topic || 'General'
      });
      validCount++;
    }

    res.json({ message: 'File processed', saved: validCount, flagged: flaggedCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to process Excel file' });
  }
});

// 2. GRADE ANSWER ENDPOINT
app.post('/api/grade', async (req, res) => {
  const { studentAnswer, correctAnswer } = req.body;

  try {
    // NERDAMER EQUIVALENCE CHECK
    // We convert both to strings, then check if they are mathematically equal
    const isEquivalent = nerdamer(studentAnswer).eq(nerdamer(correctAnswer));
    
    res.json({ 
      isCorrect: isEquivalent,
      message: isEquivalent ? 'Correct! They are mathematically equivalent.' : 'Incorrect. Try again.'
    });
  } catch (error) {
    res.json({ isCorrect: false, message: 'Invalid mathematical expression.' });
  }
});


// 3. CHECK ANSWER ENDPOINT
app.post('/api/check-answer', (req, res) => {
  const { studentAnswer } = req.body;

  // This is the target correct answer for our demo (x+1)^2
  const correctAnswer = '(x+1)^2';

  try {
    // Nerdamer magic: parse both mathematical expressions
    const targetExpr = nerdamer(correctAnswer);
    const studentExpr = nerdamer(studentAnswer);

    // Check if they are mathematically equivalent by subtracting them
    // If a - b = 0, they are equal. 
    const difference = nerdamer(`(${targetExpr.text()}) - (${studentExpr.text()})`);
    const simplified = difference.evaluate().text();

    // If the simplified difference is exactly '0', it's a match!
    const isCorrect = simplified === '0';

    res.json({ 
      isCorrect: isCorrect, 
      debug: {
        target: targetExpr.text(),
        student: studentExpr.text(),
        difference: simplified
      }
    });

  } catch (error) {
    // If Nerdamer throws an error, the user typed invalid math syntax
    res.status(400).json({ isCorrect: false, error: 'Invalid mathematical expression.' });
  }
});


// Add this route BEFORE app.listen()
app.post('/api/upload-questions', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  try {
    // Parse the Excel file from memory buffer
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert sheet to JSON
    const data = xlsx.utils.sheet_to_json(worksheet);
    
    // Validate the data
    const validQuestions = [];
    const errors = [];

    data.forEach((row, index) => {
      const rowNumber = index + 2; // +2 because of 0-index and header row

      if (!row.Question) {
        errors.push(`Row ${rowNumber}: Missing 'Question' text.`);
      }
      if (!row.Answer) {
        errors.push(`Row ${rowNumber}: Missing 'Answer' key.`);
      }
      
      if (row.Question && row.Answer) {
        validQuestions.push({
          question: row.Question,
          answerKey: row.Answer,
          type: row.Type || 'Short Answer' // Default type
        });
      }
    });

    // Send back the parsed data and validation results
    res.json({
      success: true,
      totalRows: data.length,
      validCount: validQuestions.length,
      errors: errors,
      parsedData: validQuestions
    });

  } catch (error) {
    console.error("Excel parsing error:", error);
    res.status(500).json({ error: 'Failed to parse Excel file.' });
  }
});




// Start the server - app starts to listen on the specified port
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));