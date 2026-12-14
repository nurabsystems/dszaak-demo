import { useState } from 'react';
import axios from 'axios';

export default function ExcelUploader() {
  const [file, setFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/upload-questions`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadResult(response.data);
    } catch {
      setUploadResult({ error: 'Failed to upload and parse the file.' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card">
      <h2>2. Excel Import & Validation</h2>
      <p style={{ color: 'var(--text-muted)' }}>
        Upload a spreadsheet (columns: <strong>Question</strong>, <strong>Answer</strong>, <strong>Type</strong>). The system will automatically flag rows missing required answer keys for Super Admin review.
      </p>

      <form onSubmit={handleFileUpload} style={{ marginTop: '20px' }}>
        <div className="input-group" style={{ background: 'var(--brand-light)', padding: '16px', borderRadius: '8px' }}>
          <input
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={(e) => setFile(e.target.files[0])}
            aria-label="Upload Excel file"
            style={{ border: 'none', background: 'transparent', padding: '0' }}
          />
          <button type="submit" disabled={!file || uploading}>
            {uploading ? 'Processing...' : 'Upload & Validate'}
          </button>
        </div>
      </form>

      {uploadResult && !uploadResult.error && (
        <div style={{ marginTop: '24px' }}>
          
          <div className="feedback correct" style={{ marginBottom: '16px' }}>
            ✅ Successfully processed {uploadResult.totalRows} rows. Found {uploadResult.validCount} valid questions.
          </div>

          {uploadResult.errors.length > 0 && (
            <div className="feedback incorrect" style={{ display: 'block', marginBottom: '24px' }}>
              <strong style={{ display: 'block', marginBottom: '8px' }}>⚠️ Validation Errors Flagged:</strong>
              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                {uploadResult.errors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          )}

          {uploadResult.validCount > 0 && (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Question (Raw)</th>
                    <th>Answer Key</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadResult.parsedData.map((q, i) => (
                    <tr key={i}>
                      <td>{q.question}</td>
                      <td>{q.answerKey}</td>
                      <td>{q.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {uploadResult?.error && (
        <div className="feedback incorrect" style={{ marginTop: '20px' }}>
          ⚠️ {uploadResult.error}
        </div>
      )}
    </div>
  );
}