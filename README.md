
# PhishGuard – Phishing Email & URL Detection System

PhishGuard is a web-based phishing detection system designed to analyze suspicious emails and URLs using a rule-based detection mechanism. It evaluates potential threats, calculates a risk score, and classifies inputs as Low, Medium, or High Risk.

## Features

- **Email Analyzer:** Analyzes email content to identify suspicious patterns.
- **URL Analyzer:** Checks URLs for potentially malicious characteristics.
- **Risk Scoring:** Calculates a risk score out of 100.
- **Threat Classification:** Categorizes results into Low, Medium, and High Risk.
- **Dashboard:** Displays analysis statistics and risk distribution.
- **Analysis History:** Stores and displays previous analyses.
- **Pagination:** Organizes analysis records into pages.
- **View Details:** Displays detailed analysis results.
- **Delete Analysis:** Allows users to delete saved records.
- **PDF Report:** Generates printable analysis reports.
- **MongoDB Integration:** Stores analysis records in MongoDB Atlas.
- **Security Improvements:** Includes input validation, sanitization, and security headers.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB Atlas
- Mongoose

## Project Structure

PhishGuard/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server.js
├── package.json
├── package-lock.json
├── .env
├── .gitignore
└── README.md

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
```

### 2. Open the Project Folder

```bash
cd PhishGuard
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and add:

```env
PORT=3000
MONGODB_URI=YOUR_MONGODB_CONNECTION_STRING
```

Replace the placeholder with your own MongoDB Atlas connection string.

### 5. Start the Application

```bash
npm start
```

### 6. Open in Browser

```text
http://localhost:3000
```

## Group Members

| Name | Responsibility |
|---|---|
| Farhan Ali | Security and Phishing Detection |
| Touseef | Backend and Database Development |
| Abdul Hadi | Frontend and Dashboard Development |

## Project Purpose

The purpose of PhishGuard is to demonstrate how rule-based techniques can help identify potentially suspicious emails and URLs. The system provides risk assessments to support user awareness and basic phishing detection.

## Disclaimer

PhishGuard is an educational project. Its rule-based detection results are not a guarantee that a URL or email is safe or malicious. Users should exercise caution when interacting with suspicious content.

## License

This project is developed for academic purposes.
