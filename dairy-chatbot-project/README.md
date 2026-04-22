# 🐄 Dairy Farmer Support Chatbot

AI-powered chatbot for dairy farmers with RAG (Retrieval-Augmented Generation) using Google Gemini API.


## 🚀 Quick Start

### Option 2: Run Locally
```bash
start.bat
```
Then open http://localhost:5000 in your browser.

### Option 3: Create New Public Link
```bash
START_PUBLIC.bat
```
This will generate a new ngrok URL.

## ✨ Features

- 🤖 AI-powered responses using Google Gemini
- 📚 RAG system with 25+ knowledge documents
- 🌍 Multi-language support (English, Hindi, Gujarati)
- 🐮 Disease management and treatment advice
- 🥛 Milk production calculations
- 💰 Economics and profit analysis
- 🏛️ Government schemes information
- 📊 Breed information and recommendations

## 🎯 What You Can Ask

- "How to increase milk production?"
- "Symptoms of mastitis in cows"
- "Best feed for dairy animals"
- "Government schemes for dairy farmers"
- "Calculate profit for 15 liters daily milk"
- "How to manage calf health?"

## 🛠️ Tech Stack

- **Backend:** Flask + Google Gemini API
- **Frontend:** HTML/CSS/JavaScript
- **AI:** RAG with TF-IDF vectorization
- **Public Access:** ngrok tunnel
- **Knowledge Base:** 25+ curated documents

## 📁 Project Structure

```
dairy-chatbot-project/
├── backend/
│   ├── app.py              # Flask API server
│   ├── .env                # API keys
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Web interface
│   ├── script.js           # Frontend logic
│   └── styles.css          # Styling
├── start.bat               # Run locally
├── START_PUBLIC.bat        # Run with public access
└── PUBLIC_ACCESS_INFO.txt  # Current public URL
```

## ⚙️ Configuration

1. **Gemini API Key** (already configured)
   - Located in `backend/.env`
   - Using Google Gemini Flash model

2. **Ngrok Token** (already configured)
   - Public access is ready to use
   - Free tier with warning page on first visit

## 🔗 API Endpoints

- `GET /` - Web interface
- `GET /health` - Health check
- `POST /api/chat` - Send messages
- `GET /api/languages` - Available languages
- `GET /api/modules` - Knowledge modules
- `POST /api/calculate` - Calculations

## 📱 Mobile Friendly

The web interface is fully responsive and works great on:
- 📱 Smartphones
- 💻 Tablets
- 🖥️ Desktop computers

## 🔒 Security Note

- Free ngrok shows a warning page on first visit
- Users must click "Visit Site" to continue
- This is normal and safe for free accounts

## 📊 System Status

Check `PUBLIC_ACCESS_INFO.txt` for:
- Current public URL
- Service status
- Running processes
- Test results

## 🆘 Support

For issues or questions:
1. Check `PUBLIC_ACCESS_INFO.txt` for status
2. View ngrok dashboard at http://127.0.0.1:4040
3. Check backend logs in the terminal

## 📄 License

MIT License - See LICENSE file

---

**Ready to use! Just open the public link and start chatting! 🎉**
