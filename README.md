# 🛒 SmartCart Lite — Market Basket Analysis Dashboard

A professional, production-ready web application for **Market Basket Analysis** with real-time EDA, interactive visualizations, and a modern dashboard UI built on **Python Flask + mlxtend + Chart.js**.

---

## 🚀 Quick Start

```bash
# 1. Clone / extract the project
cd smartcart_lite

# 2. Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run the app
python app.py

# 5. Open browser
http://localhost:5000
```

---

## 📁 Project Structure

```
smartcart_lite/
├── app.py                  # Flask entry point
├── config.py               # App configuration
├── requirements.txt        # Python dependencies
├── uploads/
│   └── sample.csv          # Built-in sample dataset
├── data/
│   ├── raw/                # Original uploaded files
│   ├── processed/          # Cleaned datasets
│   └── results/            # Exported results
├── models/
│   ├── apriori_model.py    # Apriori + rule generation
│   └── preprocessing.py    # Data cleaning & encoding
├── utils/
│   ├── file_handler.py     # Upload validation & storage
│   ├── eda.py              # EDA calculations
│   └── metrics.py          # Support / confidence / lift
├── api/
│   └── routes.py           # All REST API endpoints
├── templates/
│   ├── base.html           # Shared layout (sidebar, topbar)
│   ├── index.html          # Home / landing page
│   ├── upload.html         # Data upload page
│   ├── eda.html            # EDA visualizations
│   ├── rules.html          # Association rules + scatter
│   └── recommendations.html # Recommendation engine
├── static/
│   ├── css/
│   │   ├── style.css       # Core design tokens
│   │   ├── dashboard.css   # Component styles
│   │   └── responsive.css  # Mobile breakpoints
│   └── js/
│       ├── main.js         # Shared utilities
│       ├── upload.js       # Upload & preview
│       ├── eda.js          # Chart rendering
│       ├── rules.js        # Rules table & scatter
│       └── recommendation.js  # Recommendation UI
└── reports/
    ├── report.docx         # Project documentation
    └── ppt.pptx            # Presentation slides
```

---

## 🔌 REST API Endpoints

| Method | Endpoint              | Description                          |
|--------|-----------------------|--------------------------------------|
| POST   | `/api/upload`         | Upload CSV file                      |
| POST   | `/api/manual`         | Submit manual transaction text       |
| POST   | `/api/sample`         | Load built-in sample dataset         |
| GET    | `/api/eda`            | Get full EDA payload (JSON)          |
| POST   | `/api/apriori`        | Run Apriori with custom thresholds   |
| POST   | `/api/recommend`      | Get product recommendations          |
| GET    | `/api/export/rules`   | Download association rules CSV       |
| GET    | `/api/export/eda`     | Download EDA summary CSV             |
| GET    | `/api/status`         | Dataset + rules status               |

### Example: Run Apriori
```json
POST /api/apriori
{
  "min_support": 0.20,
  "min_confidence": 0.50,
  "min_lift": 1.0
}
```

### Example: Get Recommendations
```json
POST /api/recommend
{ "item": "Milk" }
```

---

## 📊 Features

| Feature | Details |
|---------|---------|
| **Data Input** | CSV upload, drag-and-drop, manual text entry |
| **EDA** | Bar, pie, histogram, line charts + co-occurrence heatmap |
| **Apriori** | mlxtend-powered with configurable thresholds |
| **Metrics** | Support, Confidence, Lift, Conviction |
| **Visualizations** | Bubble scatter (Support × Confidence × Lift) |
| **Recommendations** | Highest-confidence rule-based suggestions |
| **Export** | Association rules CSV + EDA summary CSV |
| **UI** | Dark/Light mode, responsive, sidebar navigation |

---

## 🛠 Tech Stack

- **Backend**: Python 3.11+, Flask 3.0, flask-cors
- **Analysis**: mlxtend 0.23, pandas 2.2, numpy 1.26
- **Frontend**: HTML5, CSS3 (CSS variables), ES6 JavaScript
- **Charts**: Chart.js 4.4
- **Fonts**: Syne (headings) + DM Sans (body)

---

## 📦 CSV Format

One transaction per row, items comma-separated:

```
Milk,Bread,Butter
Beer,Diapers
Milk,Bread
Bread,Butter,Eggs
```

No headers required. Items are auto-normalized (title-case).

---

## ⚙️ Configuration (`config.py`)

| Setting | Default | Description |
|---------|---------|-------------|
| `DEFAULT_MIN_SUPPORT` | `0.20` | Apriori min support |
| `DEFAULT_MIN_CONFIDENCE` | `0.50` | Apriori min confidence |
| `DEFAULT_MIN_LIFT` | `1.0` | Apriori min lift |
| `TOP_N_ITEMS` | `15` | Items shown in EDA charts |
| `MAX_CONTENT_LENGTH` | `16 MB` | Max upload file size |

---

## 📄 License

MIT — for academic and educational use.
