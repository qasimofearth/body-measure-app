# Body Measurement App

AI-powered body measurement tool for custom clothing. Get accurate measurements using just your smartphone camera.

## Features

- **Height-based calibration** - No special equipment needed
- **AI pose detection** - MediaPipe for accurate body landmark detection
- **14+ measurements** - Shoulders, chest, waist, hips, arms, legs, neck
- **Front + Side photos** - Optional side photo for better circumference accuracy
- **Export to JSON** - Easy integration with clothing platforms

## Tech Stack

**Frontend:**
- React + Vite
- WebRTC camera access
- Responsive mobile-first design

**Backend:**
- Python Flask API
- MediaPipe Pose Detection
- OpenCV for image processing

## Measurements Returned

| Category | Measurements |
|----------|-------------|
| Upper Body | Shoulder width, Chest width/circumference, Arm length, Shirt length |
| Mid Body | Waist width/circumference, Hip width/circumference |
| Lower Body | Thigh width/circumference, Trouser length |
| Other | Neck width/circumference |

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.9+

### Installation

1. **Clone the repo**
```bash
git clone https://github.com/YOUR_USERNAME/body-measure-app.git
cd body-measure-app
```

2. **Install frontend dependencies**
```bash
npm install
```

3. **Set up backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install flask flask-cors mediapipe opencv-python numpy torch torchvision
```

### Running Locally

1. **Start the backend** (Terminal 1)
```bash
cd backend
source venv/bin/activate
python app.py
# Runs on http://localhost:8001
```

2. **Start the frontend** (Terminal 2)
```bash
npm run dev
# Runs on http://localhost:5173
```

3. Open http://localhost:5173 in your browser

## Deployment

### Frontend (Vercel)

1. Connect your GitHub repo to Vercel
2. Set environment variable: `VITE_API_URL=https://your-backend-url.com`
3. Deploy

### Backend (Railway/Render)

The Python backend requires a platform that supports:
- Python 3.9+
- ~2GB RAM (for ML models)
- Persistent storage for model caching

Recommended: [Railway](https://railway.app) or [Render](https://render.com)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:8001` |

## Accuracy

- **Linear measurements:** ±2-3 cm
- **Circumferences:** ±3-5 cm (better with side photo)

For best results:
- Wear form-fitting clothes
- Ensure good lighting
- Stand 2-3m from camera
- Keep full body visible in frame

## License

MIT
