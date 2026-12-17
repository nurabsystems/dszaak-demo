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
  const correctAnswer = '(x+1)^2';

  try {
    const targetExpr = nerdamer(correctAnswer);
    const studentExpr = nerdamer(studentAnswer);

    // Use Nerdamer's built-in equality check or simplify the difference
    const difference = nerdamer(`(${targetExpr.text()}) - (${studentExpr.text()})`).simplify();
    const simplified = difference.text();

    // Check if simplified is '0' OR evaluates to 0
    const isCorrect = simplified === '0' || simplified === '0*x^2+0*x+0';

    res.json({ 
      isCorrect, 
      debug: {
        target: targetExpr.text(),
        student: studentExpr.text(),
        difference: simplified
      }
    });
  } catch (error) {
    res.status(400).json({ isCorrect: false, error: 'Invalid mathematical expression.' });
  }
});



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



// ============================================================
// SHARED v1 API – DEMO FOR WEB + MOBILE INTEGRATION (PRD WEB-04 / MOB sync)
// ============================================================

const crypto = require('crypto');

// In-memory demo store (swap to MongoDB later)
const v1Questions = {
  'Q-ALG-0001': {
    id: 'Q-ALG-0001',
    text: 'x^2 + 2x + 1',
    difficulty: 'medium',
    mcqOptions: ['(x+1)^2', '(x+1)(x+1)', '(x-1)^2', 'x^2 + 1'],
    answerKey: '(x+1)^2',
    topic: 'Algebraic Expression',
  },
  'Q-ALG-0002': {
    id: 'Q-ALG-0002',
    text: 'x^2 - 1',
    difficulty: 'easy',
    mcqOptions: ['(x-1)(x+1)', '(x+1)^2', 'x^2 + 1', '(x-1)^2'],
    answerKey: '(x-1)(x+1)',
    topic: 'Algebraic Expression',
  },
};

// Idempotency store: key -> response
const v1Attempts = new Map();
// Simple progress store (replace with MongoDB in real app)
const v1Progress = new Map();

// Helper: normalize harmless formatting
function normalizeMathInput(str) {
  return String(str || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/\*/g, '')
    .toLowerCase();
}

// Helper: server-side math equivalence
function isMathEquivalent(studentAnswer, correctAnswer) {
  try {
    const targetExpr = nerdamer(correctAnswer);
    const studentExpr = nerdamer(studentAnswer);
    const difference = nerdamer(`(${targetExpr.text()}) - (${studentExpr.text()})`).simplify();
    const simplified = difference.text();
    return simplified === '0' || simplified === '0*x^2+0*x+0';
  } catch (e) {
    return false;
  }
}

// GET /api/v1/questions/:id – versioned question endpoint
app.get('/api/v1/questions/:id', (req, res) => {
  const q = v1Questions[req.params.id];
  if (!q) return res.status(404).json({ error: 'Question not found' });

  res.json({
    apiVersion: 'v1',
    question: q,
  });
});

// POST /api/v1/attempts – idempotent submission
// Header required: Idempotency-Key
app.post('/api/v1/attempts', (req, res) => {
  const idemKey = req.header('Idempotency-Key');
  if (!idemKey) {
    return res.status(400).json({ error: 'Idempotency-Key header is required' });
  }

  // If already processed, return the same response
  if (v1Attempts.has(idemKey)) {
    return res.json({
      ...v1Attempts.get(idemKey),
      deduplicated: true,
    });
  }

  const { questionId, mode, answer } = req.body;
  const question = v1Questions[questionId];
  if (!question) {
    return res.status(404).json({ error: 'Question not found' });
  }

  let isCorrect = false;
  if (mode === 'mcq') {
    isCorrect = normalizeMathInput(answer) === normalizeMathInput(question.answerKey);
  } else {
    // typed, mixed, auto -> use symbolic equivalence
    isCorrect = isMathEquivalent(answer, question.answerKey);
  }

  const xpAwarded = isCorrect ? 10 : 0;

  // update progress (simple demo)
  const userId = req.body.userId || 'demo-user';
  const current = v1Progress.get(userId) || { xp: 0, attempts: 0 };
  current.xp += xpAwarded;
  current.attempts += 1;
  v1Progress.set(userId, current);

  const response = {
    attemptId: crypto.randomUUID(),
    questionId,
    mode,
    isCorrect,
    xpAwarded,
    progress: current,
    message: isCorrect ? 'Correct! Mathematically equivalent.' : 'Incorrect.',
  };

  v1Attempts.set(idemKey, response);
  res.json(response);
});

// GET /api/v1/progress/:userId – shared progress endpoint
app.get('/api/v1/progress/:userId', (req, res) => {
  const progress = v1Progress.get(req.params.userId) || { xp: 0, attempts: 0 };
  res.json({
    apiVersion: 'v1',
    userId: req.params.userId,
    progress,
  });
});



// Start the server - app starts to listen on the specified port
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));