# dszaak-demo
# DSZaak Full-Stack Prototype

A focused technical prototype demonstrating how to solve three critical challenges outlined in the DSZaak platform requirements:
1. **Symbolic Math Checking:** Automatically validating mathematically equivalent free-text student answers.
2. **Data Pipelines:** Importing structured data from Excel and flagging missing answer keys.
3. **Accessible UI:** A responsive, clean interface with proper ARIA labels and keyboard navigation.

## 🚀 Live Demo
- **Frontend:** [https://dszaak-demo.vercel.app](https://dszaak-demo.vercel.app)
- **Backend API:** [https://dszaak-demo.onrender.com](https://dszaak-demo.onrender.com)

*(Note: The backend is hosted on Render's free tier and may take 30-50 seconds to spin up after periods of inactivity.)*

---

## 🛠 Tech Stack

*   **Frontend:** React, Vite, KaTeX (for LaTeX math rendering), Axios.
*   **Backend:** Node.js, Express.js, MongoDB (Mongoose), Nerdamer (Symbolic Math Engine), Multer (File Uploads).
*   **Data Processing:** SheetJS (XLSX) - *secured against recent CVEs using a vendored tarball.*
*   **Deployment:** Vercel (Frontend) & Render (Backend).

---

## 🧠 How It Works (Key Technical Achievements)

### 1. Symbolic Answer Checker (`/components/SymbolicChecker.jsx`)
Traditional string-matching fails math quizzes. For example, `(x+1)^2` and `x^2 + 2x + 1` are the same answer. 
*   **Solution:** The frontend sends the student's raw text to the backend. The backend uses **Nerdamer** to parse both the correct answer and the student's answer into mathematical expressions. It then subtracts one from the other. If the simplified difference is exactly `0`, the answer is mathematically equivalent.
*   **Rendering:** The frontend uses **KaTeX** (via `react-katex`) to render clean, accessible math notation from raw LaTeX strings.

### 2. Excel Import & Validation (`/components/ExcelUploader.jsx`)
Super Admins need to upload bulk questions without breaking the database.
*   **Solution:** The frontend sends an `.xlsx` file via `FormData`. The backend uses `multer` to catch the file in memory and `xlsx` to parse the sheet.
*   **Validation:** The backend iterates through the rows. If a row is missing a `Question` or `Answer` column, it doesn't just crash; it pushes a specific error (`Row 2: Missing 'Answer' key`) to a validation array, allowing the Admin to review and fix the Excel file before finalizing the import.

### 3. Accessibility & UI Design
*   Styled to match the DSZaak brand palette (academic teals and light blue panels).
*   All interactive elements (inputs, buttons) feature explicit `aria-labels` and visible focus rings for keyboard navigation.
*   Feedback alerts use `role="alert"` so screen readers announce when an answer is correct or incorrect.

---

## 💻 Local Development Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/nurabsystems/dszaak-demo.git
   cd dszaak-demo

   

2. Backend Setup:

bash
cd backend
npm install
# Create a .env file with your MongoDB URI
echo "MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/dszaak" > .env
npm start
Frontend Setup:

bash
cd ../frontend
npm install
# Create a .env file pointing to your local backend
echo "VITE_API_URL=http://localhost:5000" > .env
npm run dev

🏗 Architectural Note
The codebase is intentionally componentized. App.jsx acts solely as a layout shell, while heavy lifting is delegated to SymbolicChecker.jsx and ExcelUploader.jsx. This ensures maintainability and makes it easy to drop these components into a larger LMS codebase.

