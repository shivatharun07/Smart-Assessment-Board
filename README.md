# 🎓 Smart Assessment Board

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

A modern, highly secure, full-stack online examination and student assessment system built on the **MERN** stack (MongoDB, Express, React, Node.js) with **TypeScript** and **Tailwind CSS**.

The system features robust role-based access control, automated anti-cheating mechanisms, dynamic performance analytics, and gamified student engagement via global leaderboards.

---

## ✨ Features

### 🔐 Exam Security & Anti-Cheating
*   **Tab-Switch Detection**: Monitors when a student unfocuses the exam tab and logs the infraction.
*   **Fullscreen Enforcement**: Enforces a focused exam view to prevent navigation away from the exam interface.
*   **Context Menu Blocking**: Disables right-clicks and copy shortcuts on active exam pages.
*   **Session Verification**: Backend middleware logs and tracks active exam requests and headers for integrity checks.

### 📚 Question Bank System
*   **Categorization**: Organize questions by topics, categories, and difficulty levels.
*   **Dynamic Pools**: Select and assign specific question banks to active exams.
*   **Ad-hoc Management**: Admins can add, edit, and delete questions with custom options.

### 📊 Results & Analytics
*   **Visual Charts**: Interactive dashboards presenting grade distributions, score charts, and trends using Recharts.
*   **Post-Exam Review**: Fully review correct/incorrect answers with custom feedback to aid student learning.
*   **PDF Results Export**: Students can download formal summaries of their exam results directly as a PDF.

### 🏆 Gamification
*   **Leaderboard**: Dynamic score tracking that lists student rankings to drive healthy academic competition.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts, Lucide React, Axios |
| **Backend** | Node.js, Express, JSON Web Tokens (JWT), Dotenv |
| **Database** | MongoDB (via Mongoose ODM) |

---

## 📂 Directory Structure

```text
smart-board-exam-system/
├── backend/               # Express backend API
│   ├── config/            # DB and application config
│   ├── controllers/       # Route handlers
│   ├── middleware/        # Authentication and Exam Security
│   ├── models/            # Mongoose Schemas (User, Exam, Result, QuestionBank)
│   ├── routes/            # API Endpoints
│   └── server.js          # Entry point
├── frontend/              # React frontend application
│   ├── public/            # Static assets
│   └── src/               # React components, contexts, pages, styles
└── README.md              # Project documentation
```

---

## 🚀 Getting Started

### 📋 Prerequisites
*   Node.js (v16.x or higher)
*   npm (v8.x or higher)
*   MongoDB Instance (Local or MongoDB Atlas)

### 🔧 Installation & Setup

1. **Clone the Repository**
   ```bash
   git clone https://github.com/shivatharun07/Smart-Assessment-Board.git
   cd Smart-Assessment-Board/smart-board-exam-system
   ```

2. **Backend Setup**
   *   Navigate to the backend directory:
       ```bash
       cd backend
       ```
   *   Install dependencies:
       ```bash
       npm install
       ```
   *   Create a `.env` file in the `backend/` directory:
       ```env
       PORT=5000
       MONGO_URI=mongodb://localhost:27017/smart-board-exams
       JWT_SECRET=your_jwt_secret_key
       ```
   *   Seed the database with sample exam data (Optional):
       ```bash
       node seedDatabase.js
       ```
   *   Start the backend server:
       ```bash
       npm start
       ```

3. **Frontend Setup**
   *   Open a new terminal and navigate to the frontend directory:
       ```bash
       cd ../frontend
       ```
   *   Install dependencies:
       ```bash
       npm install
       ```
   *   Start the React development server:
       ```bash
       npm start
       ```

---

## 💻 Available Run Scripts

### Backend (`/backend`)
*   `npm start`: Runs the production/development Node.js server.

### Frontend (`/frontend`)
*   `npm start`: Starts the local React application on [http://localhost:3000](http://localhost:3000).
*   `npm run build`: Bundles the React application for production deployment.
