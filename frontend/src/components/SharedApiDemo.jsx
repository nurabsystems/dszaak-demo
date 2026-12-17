import { useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export default function SharedApiDemo() {
  const [questionId, setQuestionId] = useState('Q-ALG-0001');
  const [mode, setMode] = useState('typed'); // mcq | typed | mixed | auto
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [idemKey, setIdemKey] = useState(() => crypto.randomUUID());
  const [retryCount, setRetryCount] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await axios.post(
        `${API}/api/v1/attempts`,
        { questionId, mode, answer, userId: 'demo-user' },
        { headers: { 'Idempotency-Key': idemKey } }
      );
      setResult(res.data);
    } catch (err) {
      setResult({ error: err.response?.data?.error || 'Request failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleRetrySameKey = async () => {
    // Simulates network retry with SAME idempotency key -> should NOT duplicate XP
    setRetryCount(c => c + 1);
    setLoading(true);
    try {
      const res = await axios.post(
        `${API}/api/v1/attempts`,
        { questionId, mode, answer, userId: 'demo-user' },
        { headers: { 'Idempotency-Key': idemKey } }
      );
      setResult(res.data);
    } catch (err) {
      setResult({ error: err.response?.data?.error || 'Request failed' });
    } finally {
      setLoading(false);
    }
  };

  const newAttempt = () => {
    setIdemKey(crypto.randomUUID());
    setRetryCount(0);
    setResult(null);
    setAnswer('');
  };

  return (
    <div className="card">
      <h2>3. Shared v1 API Demo (Web + Mobile Contract)</h2>
      <p style={{ color: 'var(--text-muted)' }}>
        Demonstrates versioned API, configurable answer modes, unique question IDs, and idempotent mobile-safe submissions.
      </p>

      <div style={{ marginBottom: 12 }}>
        <label style={{ fontWeight: 600 }}>Question ID: </label>
        <select value={questionId} onChange={(e) => setQuestionId(e.target.value)}>
          <option value="Q-ALG-0001">Q-ALG-0001 – x^2 + 2x + 1</option>
          <option value="Q-ALG-0002">Q-ALG-0002 – x^2 - 1</option>
        </select>
      </div>

      <div style={{ marginBottom: 12 }}>
        <label style={{ fontWeight: 600 }}>Answer Mode: </label>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="mcq">MCQ only</option>
          <option value="typed">Typed only</option>
          <option value="mixed">Mixed</option>
          <option value="auto">Auto by difficulty</option>
        </select>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <input
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="e.g. (x+1)^2 or x^2+2x+1"
            aria-label="Answer"
          />
          <button type="submit" disabled={loading || !answer.trim()}>
            {loading ? 'Submitting...' : 'Submit Attempt'}
          </button>
        </div>
      </form>

      <div style={{ marginTop: 8 }}>
        <small style={{ color: 'var(--text-muted)' }}>
          Idempotency-Key: {idemKey.slice(0, 8)}... | Retries: {retryCount}
        </small>
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={handleRetrySameKey} disabled={loading}>
          Retry Same Submission (Idempotency Test)
        </button>
        <button onClick={newAttempt} style={{ marginLeft: 8 }}>
          New Attempt
        </button>
      </div>

      {result && (
        <div style={{ marginTop: 16 }}>
          <pre style={{ background: '#f1f3f5', padding: 12, borderRadius: 6, overflowX: 'auto' }}>
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}