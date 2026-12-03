import { useState } from 'react';
import axios from 'axios';
import { BlockMath } from 'react-katex';
import 'katex/dist/katex.min.css';

export default function SymbolicChecker() {
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleCheckAnswer = async (e) => {
    e.preventDefault();
    if (!userAnswer.trim()) return;
    setLoading(true);
    setResult(null);
    setErrorMessage('');

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/check-answer`, {
        studentAnswer: userAnswer
      });
      setResult(response.data.isCorrect ? 'correct' : 'incorrect');
    } catch {
      setErrorMessage("Could not connect to the server.");
      setResult('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>1. Symbolic Answer Checker</h2>
      <p style={{ color: 'var(--text-muted)' }}>
        Demonstrating math equivalence. Students can enter answers in multiple formats (e.g., expanded vs factored).
      </p>

      {/* Styled Question Box */}
      <div className="question-box">
        <p style={{ margin: '0 0 16px 0', fontWeight: 500, color: 'var(--brand-dark)' }}>
          Simplify the following expression:
        </p>
        <div style={{ fontSize: '1.3rem', textAlign: 'center', padding: '10px 0' }}>
          <BlockMath math="x^2 + 2x + 1" />
        </div>
      </div>

      <form onSubmit={handleCheckAnswer}>
        <div className="input-group">
          <input
            type="text"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            placeholder="e.g., (x+1)^2 or (x+1)(x+1)"
            aria-label="Enter your mathematical answer"
          />
          <button type="submit" disabled={loading || !userAnswer.trim()}>
            {loading ? 'Checking...' : 'Submit Answer'}
          </button>
        </div>
        <small style={{ color: 'var(--text-muted)' }}>
          Try typing: (x+1)^2 or x^2+2x+1
        </small>
      </form>

      {result === 'correct' && <div className="feedback correct" role="alert">✅ Correct! Mathematically equivalent.</div>}
      {result === 'incorrect' && <div className="feedback incorrect" role="alert">❌ Incorrect. The expressions are not equivalent.</div>}
      {result === 'error' && <div className="feedback incorrect" role="alert">⚠️ {errorMessage}</div>}
    </div>
  );
}