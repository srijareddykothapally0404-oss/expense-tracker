# Smart Expense Tracker Pro

A responsive, browser-based expense tracker for recording and analyzing personal spending. It uses vanilla HTML, CSS, and JavaScript, so no backend or build step is required.

## Features

- Add, edit, and delete expenses
- Categorize expenses across food, travel, shopping, education, health, entertainment, utilities, investment, and other
- Automatically categorize expenses based on keywords in the expense name
- Track total, monthly, and average daily spending
- Set monthly budgets and view remaining budget and annual budget reports
- Manage daily, weekly, monthly, and yearly recurring expenses
- Search, filter, and sort expense records
- Browse expenses by month
- View category, trend, top-expense, and daily-spending charts
- Switch between light and dark themes
- Export and import data as JSON
- Store expense and budget data locally in the browser

## Technologies

- HTML5
- CSS3
- JavaScript (ES6)
- [Chart.js](https://www.chartjs.org/) for analytics charts
- Browser `localStorage` and `FileReader`

## Getting Started

### Requirements

- A modern web browser
- An internet connection to load Chart.js from the CDN

### Run the App

1. Download or clone this project.
2. Open `index.html` directly in a browser, or serve the project with a local static server.

For a local server using Python:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Usage

1. Enter the expense name and amount.
2. Choose a date and category, and optionally add notes.
3. Enable **Recurring Expense** to schedule a daily, weekly, monthly, or yearly entry.
4. Click **Add Expense** to save it.
5. Use the search and filter controls to find records.
6. Open **Set Budget** to set a monthly spending limit.
7. Use the tabs to switch between all expenses, monthly view, recurring expenses, and analytics.

Use the **Export** button to download a JSON backup. Use **Import** to restore a previously exported backup.

## Data Storage

The app stores data in browser `localStorage` under:

- `expenses` - saved expense records
- `budget` - current and month-specific budget values
- `darkMode` - theme preference

Data remains in the same browser and profile. Clearing browser storage will remove saved expenses and budgets.

## Project Structure

```text
expense-tacker/
├── index.html    # Application markup
├── style.css     # Responsive layout and themes
├── script.js     # Expense, budget, recurring, import/export, and chart logic
└── README.md     # Project documentation
```

## Browser Compatibility

The app is intended for current versions of Chrome, Edge, Firefox, and Safari.