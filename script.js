
class ExpenseTracker {
    constructor() {
        this.expenses = this.loadData('expenses') || [];
        this.budget = this.loadData('budget') || { amount: 0 };
        this.budget.monthly = this.budget.monthly || {};
        this.currentViewMonth = new Date();
        this.charts = {};
        this.initialize();
    }

    // ========================================
    // INITIALIZATION
    // ========================================

    initialize() {
        this.setupEventListeners();
        this.setDefaultDate();
        this.loadTheme();
        this.processRecurringExpenses();
        this.renderAll();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('expense-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // Theme toggle
        document.getElementById('theme-toggle').addEventListener('click', () => {
            this.toggleDarkMode();
        });

        // Budget modal
        document.getElementById('budget-btn').addEventListener('click', () => {
            this.openBudgetModal();
        });
        document.getElementById('close-budget-modal').addEventListener('click', () => {
            this.closeBudgetModal();
        });
        document.getElementById('cancel-budget').addEventListener('click', () => {
            this.closeBudgetModal();
        });
        document.getElementById('save-budget').addEventListener('click', () => {
            this.saveBudget();
        });

        // Budget suggestions
        document.querySelectorAll('.suggestion-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                const amount = e.target.dataset.amount;
                document.getElementById('budget-amount').value = amount;
            });
        });

        // Export/Import
        document.getElementById('export-btn').addEventListener('click', () => {
            this.exportData();
        });
        document.getElementById('import-btn').addEventListener('click', () => {
            this.openImportModal();
        });
        document.getElementById('close-import-modal').addEventListener('click', () => {
            this.closeImportModal();
        });
        document.getElementById('cancel-import').addEventListener('click', () => {
            this.closeImportModal();
        });
        document.getElementById('select-file-btn').addEventListener('click', () => {
            document.getElementById('import-file').click();
        });
        document.getElementById('import-file').addEventListener('change', (e) => {
            this.importData(e);
        });

        // Recurring checkbox
        document.getElementById('is-recurring').addEventListener('change', (e) => {
            document.getElementById('recurring-options').style.display = 
                e.target.checked ? 'block' : 'none';
        });

        // Search and filters
        document.getElementById('search-input').addEventListener('input', () => {
            this.renderExpenses();
        });
        document.getElementById('filter-category').addEventListener('change', () => {
            this.renderExpenses();
        });
        document.getElementById('sort-by').addEventListener('change', () => {
            this.renderExpenses();
        });

        // Tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Month navigation
        document.getElementById('prev-month').addEventListener('click', () => {
            this.changeMonth(-1);
        });
        document.getElementById('next-month').addEventListener('click', () => {
            this.changeMonth(1);
        });

        // Modal overlay clicks
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.remove('active');
            });
        });
    }

    setDefaultDate() {
        document.getElementById('expense-date').valueAsDate = new Date();
    }

    // ========================================
    // THEME MANAGEMENT
    // ========================================

    toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const icon = document.getElementById('theme-icon');
        const isDark = document.body.classList.contains('dark-mode');
        icon.textContent = isDark ? '☀️' : '🌙';
        this.saveData('darkMode', isDark);
        this.updateCharts();
    }

    loadTheme() {
        const isDark = this.loadData('darkMode');
        if (isDark) {
            document.body.classList.add('dark-mode');
            document.getElementById('theme-icon').textContent = '☀️';
        }
    }

    // ========================================
    // DATA MANAGEMENT
    // ========================================

    saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    loadData(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    }

    saveExpenses() {
        this.saveData('expenses', this.expenses);
    }

    getMonthKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }

    getBudgetForMonth(date) {
        const monthKey = this.getMonthKey(date);
        return this.budget.monthly[monthKey] ?? this.budget.amount;
    }

    // ========================================
    // AUTO-CATEGORIZATION
    // ========================================

    autoCategory(name) {
        const lower = name.toLowerCase();
        const keywords = {
            'Food': ['food', 'restaurant', 'cafe', 'coffee', 'dinner', 'lunch', 'breakfast', 
                     'snack', 'grocery', 'pizza', 'burger', 'meal', 'kitchen', 'dining'],
            'Travel': ['bus', 'train', 'flight', 'taxi', 'uber', 'ola', 'petrol', 'fuel', 
                      'parking', 'metro', 'auto', 'cab', 'airport', 'ticket'],
            'Shopping': ['amazon', 'flipkart', 'shop', 'clothes', 'shoes', 'mall', 'store', 
                        'buy', 'purchase', 'fashion', 'apparel'],
            'Education': ['book', 'course', 'tuition', 'school', 'college', 'class', 'study', 
                         'education', 'learning', 'exam', 'fee'],
            'Health': ['medicine', 'doctor', 'hospital', 'pharmacy', 'medical', 'gym', 
                      'fitness', 'health', 'clinic', 'checkup'],
            'Entertainment': ['movie', 'game', 'concert', 'netflix', 'spotify', 'ticket', 
                            'entertainment', 'theatre', 'show', 'subscription'],
            'Utilities': ['electricity', 'water', 'internet', 'phone', 'rent', 'wifi', 
                         'bill', 'utility', 'maintenance', 'gas'],
            'Investment': ['stock', 'mutual fund', 'sip', 'investment', 'savings', 'fd', 
                          'insurance', 'premium']
        };

        for (let category in keywords) {
            if (keywords[category].some(keyword => lower.includes(keyword))) {
                return category;
            }
        }
        return document.getElementById('expense-category').value;
    }

    // ========================================
    // EXPENSE OPERATIONS
    // ========================================

    addExpense() {
        const name = document.getElementById('expense-name').value.trim();
        const amount = parseFloat(document.getElementById('expense-amount').value);
        const category = this.autoCategory(name);
        const date = document.getElementById('expense-date').value;
        const notes = document.getElementById('expense-notes').value.trim();
        const isRecurring = document.getElementById('is-recurring').checked;
        const frequency = document.getElementById('recurring-frequency').value;

        if (!name || !amount || amount <= 0 || !date) {
            this.showNotification('Please fill in all required fields', 'error');
            return;
        }

        const expense = {
            id: Date.now() + Math.random(),
            name,
            amount,
            category,
            date,
            notes,
            isRecurring,
            frequency: isRecurring ? frequency : null,
            createdAt: new Date().toISOString()
        };

        this.expenses.push(expense);
        this.saveExpenses();
        this.renderAll();
        this.clearForm();
        this.showNotification(`Expense "${name}" added successfully!`, 'success');
    }

    deleteExpense(id) {
        const expense = this.expenses.find(e => e.id === id);
        if (!expense) return;

        if (confirm(`Are you sure you want to delete "${expense.name}"?`)) {
            this.expenses = this.expenses.filter(e => e.id !== id);
            this.saveExpenses();
            this.renderAll();
            this.showNotification('Expense deleted', 'info');
        }
    }

    editExpense(id) {
        const expense = this.expenses.find(e => e.id === id);
        if (!expense) return;

        document.getElementById('expense-name').value = expense.name;
        document.getElementById('expense-amount').value = expense.amount;
        document.getElementById('expense-category').value = expense.category;
        document.getElementById('expense-date').value = expense.date;
        document.getElementById('expense-notes').value = expense.notes || '';
        document.getElementById('is-recurring').checked = expense.isRecurring || false;
        
        if (expense.isRecurring) {
            document.getElementById('recurring-options').style.display = 'block';
            document.getElementById('recurring-frequency').value = expense.frequency;
        }

        this.deleteExpense(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        this.showNotification('Edit the expense and click "Add Expense" to save', 'info');
    }

    clearForm() {
        document.getElementById('expense-form').reset();
        this.setDefaultDate();
        document.getElementById('recurring-options').style.display = 'none';
    }

    // ========================================
    // RECURRING EXPENSES
    // ========================================

    processRecurringExpenses() {
        const today = new Date();
        const recurring = this.expenses.filter(e => e.isRecurring);
        let added = 0;

        recurring.forEach(template => {
            const lastDate = new Date(template.date);
            const daysSince = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

            let shouldAdd = false;
            switch(template.frequency) {
                case 'daily': shouldAdd = daysSince >= 1; break;
                case 'weekly': shouldAdd = daysSince >= 7; break;
                case 'monthly': shouldAdd = daysSince >= 30; break;
                case 'yearly': shouldAdd = daysSince >= 365; break;
            }

            if (shouldAdd && daysSince > 0) {
                const newExpense = {
                    ...template,
                    id: Date.now() + Math.random(),
                    date: today.toISOString().split('T')[0],
                    createdAt: new Date().toISOString()
                };
                this.expenses.push(newExpense);
                added++;
            }
        });

        if (added > 0) {
            this.saveExpenses();
            this.showNotification(`${added} recurring expense(s) added`, 'success');
        }
    }

    // ========================================
    // RENDERING
    // ========================================

    renderAll() {
        this.updateDashboard();
        this.renderExpenses();
        this.renderMonthlyView();
        this.renderRecurring();
        this.updateCharts();
        this.renderAnnualBudgetReport();
    }

    updateDashboard() {
        const total = this.expenses.reduce((sum, e) => sum + e.amount, 0);
        const thisMonth = this.getMonthExpenses(new Date());
        const lastMonth = this.getMonthExpenses(
            new Date(new Date().setMonth(new Date().getMonth() - 1))
        );
        
        document.getElementById('total-expenses').textContent = total.toFixed(2);
        document.getElementById('month-expenses').textContent = thisMonth.toFixed(2);
        
        const currentBudget = this.getBudgetForMonth(new Date());
        const budgetRemaining = currentBudget - thisMonth;
        document.getElementById('budget-remaining').textContent = budgetRemaining.toFixed(2);
        
        const daysInMonth = new Date().getDate();
        const avgDaily = thisMonth / daysInMonth;
        document.getElementById('avg-daily').textContent = avgDaily.toFixed(2);

        // Trends
        this.updateTrends(thisMonth, lastMonth, budgetRemaining, currentBudget);
    }

    updateTrends(thisMonth, lastMonth, budgetRemaining, currentBudget) {
        const monthChange = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth * 100) : 0;
        const monthTrend = document.getElementById('month-trend');
        
        if (monthChange > 0) {
            monthTrend.innerHTML = `<span class="trend-up">↑ ${monthChange.toFixed(1)}% vs last month</span>`;
        } else if (monthChange < 0) {
            monthTrend.innerHTML = `<span class="trend-down">↓ ${Math.abs(monthChange).toFixed(1)}% vs last month</span>`;
        } else {
            monthTrend.innerHTML = '<span>No change from last month</span>';
        }

        const budgetTrend = document.getElementById('budget-trend');
        if (currentBudget > 0) {
            const budgetPercentage = (thisMonth / currentBudget * 100);
            budgetTrend.innerHTML = `${budgetPercentage.toFixed(1)}% of budget used`;
        } else {
            budgetTrend.innerHTML = 'No budget set';
        }
    }

    renderExpenses() {
        const searchTerm = document.getElementById('search-input').value.toLowerCase();
        const filterCategory = document.getElementById('filter-category').value;
        const sortBy = document.getElementById('sort-by').value;

        let filtered = this.expenses.filter(e => {
            const matchesSearch = e.name.toLowerCase().includes(searchTerm) || 
                                (e.notes && e.notes.toLowerCase().includes(searchTerm));
            const matchesCategory = !filterCategory || e.category === filterCategory;
            return matchesSearch && matchesCategory;
        });

        filtered = this.sortExpenses(filtered, sortBy);

        const list = document.getElementById('expense-list');
        
        if (filtered.length === 0) {
            list.innerHTML = this.getEmptyState('No expenses found', 
                'Try adjusting your search or filters');
            return;
        }

        list.innerHTML = filtered.map(e => this.createExpenseHTML(e)).join('');
    }

    sortExpenses(expenses, sortBy) {
        return expenses.sort((a, b) => {
            switch(sortBy) {
                case 'date-desc': return new Date(b.date) - new Date(a.date);
                case 'date-asc': return new Date(a.date) - new Date(b.date);
                case 'amount-desc': return b.amount - a.amount;
                case 'amount-asc': return a.amount - b.amount;
                case 'name-asc': return a.name.localeCompare(b.name);
                case 'name-desc': return b.name.localeCompare(a.name);
                default: return 0;
            }
        });
    }

    createExpenseHTML(expense) {
        return `
            <div class="expense-item">
                <div class="expense-info">
                    <div class="expense-name">
                        ${expense.name}
                        ${expense.isRecurring ? 
                            `<span class="recurring-badge">🔄 ${expense.frequency}</span>` : ''}
                    </div>
                    <div class="expense-details">
                        <span class="category-badge category-${expense.category.toLowerCase()}">
                            ${expense.category}
                        </span>
                        <span>📅 ${this.formatDate(expense.date)}</span>
                        ${expense.notes ? `<span>📝 ${expense.notes}</span>` : ''}
                    </div>
                </div>
                <div class="expense-amount">₹${expense.amount.toFixed(2)}</div>
                <div class="expense-actions">
                    <button class="btn btn-primary btn-small" onclick="tracker.editExpense(${expense.id})">
                        ✏️
                    </button>
                    <button class="btn btn-danger btn-small" onclick="tracker.deleteExpense(${expense.id})">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }

    getEmptyState(title, message) {
        return `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <h3>${title}</h3>
                <p>${message}</p>
            </div>
        `;
    }

    // ========================================
    // MONTHLY VIEW
    // ========================================

    changeMonth(delta) {
        this.currentViewMonth.setMonth(this.currentViewMonth.getMonth() + delta);
        this.renderMonthlyView();
    }

    renderMonthlyView() {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
        
        document.getElementById('current-month-display').textContent = 
            `${monthNames[this.currentViewMonth.getMonth()]} ${this.currentViewMonth.getFullYear()}`;

        const monthExpenses = this.getMonthExpensesFiltered(this.currentViewMonth);
        const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
        
        this.renderBudgetTracker(total, this.getBudgetForMonth(this.currentViewMonth));
        this.renderMonthlyExpenseList(monthExpenses);
        this.renderMonthlySummary(monthExpenses, total);
    }

    renderBudgetTracker(total, budgetAmount) {
        const budgetTracker = document.getElementById('budget-tracker');
        const budgetPercentage = budgetAmount > 0 ? 
            Math.min((total / budgetAmount * 100), 100) : 0;
        const isOverBudget = total > budgetAmount;
        
        budgetTracker.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span style="font-weight: 700;">Budget: ₹${budgetAmount.toFixed(2)}</span>
                <span style="font-weight: 700; color: ${isOverBudget ? 'var(--danger)' : 'var(--success)'}">
                    Spent: ₹${total.toFixed(2)}
                </span>
            </div>
            <div class="budget-bar">
                <div class="budget-progress ${isOverBudget ? 'over-budget' : ''}" 
                     style="width: ${budgetPercentage}%">
                    ${budgetPercentage.toFixed(0)}%
                </div>
            </div>
            ${isOverBudget ? 
                '<p style="color: var(--danger); margin-top: 10px; font-weight: 600;">⚠️ Over budget!</p>' : 
                '<p style="color: var(--success); margin-top: 10px; font-weight: 600;">✅ Within budget</p>'}
        `;
    }

    renderMonthlyExpenseList(monthExpenses) {
        const list = document.getElementById('monthly-expense-list');
        
        if (monthExpenses.length === 0) {
            list.innerHTML = this.getEmptyState('No expenses this month', 
                'Start adding expenses to track your spending');
            return;
        }

        list.innerHTML = monthExpenses.map(e => this.createExpenseHTML(e)).join('');
    }

    renderMonthlySummary(monthExpenses, total) {
        const summary = document.getElementById('monthly-summary');
        const categoryBreakdown = {};
        
        monthExpenses.forEach(e => {
            categoryBreakdown[e.category] = (categoryBreakdown[e.category] || 0) + e.amount;
        });

        const sortedCategories = Object.entries(categoryBreakdown)
            .sort((a, b) => b[1] - a[1]);

        summary.innerHTML = `
            <h3 style="margin-bottom: 1rem; font-size: 1.25rem;">Category Breakdown</h3>
            <div style="display: grid; gap: 0.75rem;">
                ${sortedCategories.map(([category, amount]) => {
                    const percentage = (amount / total * 100).toFixed(1);
                    return `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="category-badge category-${category.toLowerCase()}">
                                ${category}
                            </span>
                            <div style="display: flex; align-items: center; gap: 1rem;">
                                <span style="color: var(--text-secondary);">${percentage}%</span>
                                <span style="font-weight: 700;">₹${amount.toFixed(2)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    getMonthExpensesFiltered(date) {
        const monthKey = this.getMonthKey(date);
        return this.expenses.filter(e => {
            return e.date.substring(0, 7) === monthKey;
        });
    }

    getMonthExpenses(date) {
        return this.getMonthExpensesFiltered(date)
            .reduce((sum, e) => sum + e.amount, 0);
    }

    renderAnnualBudgetReport() {
        const year = new Date().getFullYear() - 1;
        const rows = [];
        let totalBudget = 0;
        let totalSpent = 0;

        for (let month = 0; month < 12; month++) {
            const date = new Date(year, month, 1);
            const budget = this.getBudgetForMonth(date);
            const spent = this.getMonthExpenses(date);
            totalBudget += budget;
            totalSpent += spent;
            rows.push(`
                <tr>
                    <td>${date.toLocaleDateString('en-US', { month: 'long' })}</td>
                    <td>₹${budget.toFixed(2)}</td>
                    <td>₹${spent.toFixed(2)}</td>
                    <td class="${spent > budget ? 'annual-report-over' : 'annual-report-within'}">
                        ₹${(budget - spent).toFixed(2)}
                    </td>
                </tr>
            `);
        }

        document.getElementById('annual-budget-report').innerHTML = `
            <div class="annual-report-header">
                <div>
                    <h3>Previous Year Budget Report (${year})</h3>
                    <p>Unused amounts do not carry over. Months without a saved budget use your current monthly budget.</p>
                </div>
                <div class="annual-report-totals">
                    <span>Budget: ₹${totalBudget.toFixed(2)}</span>
                    <span>Spent: ₹${totalSpent.toFixed(2)}</span>
                </div>
            </div>
            <div class="annual-report-table-wrap">
                <table class="annual-report-table">
                    <thead>
                        <tr><th>Month</th><th>Budget</th><th>Spent</th><th>Remaining</th></tr>
                    </thead>
                    <tbody>${rows.join('')}</tbody>
                    <tfoot>
                        <tr>
                            <th>Total</th>
                            <th>₹${totalBudget.toFixed(2)}</th>
                            <th>₹${totalSpent.toFixed(2)}</th>
                            <th class="${totalSpent > totalBudget ? 'annual-report-over' : 'annual-report-within'}">
                                ₹${(totalBudget - totalSpent).toFixed(2)}
                            </th>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `;
    }

    // ========================================
    // RECURRING VIEW
    // ========================================

    renderRecurring() {
        const recurring = this.expenses.filter(e => e.isRecurring);
        const list = document.getElementById('recurring-list');

        if (recurring.length === 0) {
            list.innerHTML = this.getEmptyState('No recurring expenses', 
                'Mark expenses as recurring to track them here');
            return;
        }

        list.innerHTML = recurring.map(e => this.createExpenseHTML(e)).join('');
    }

    // ========================================
    // CHARTS
    // ========================================

    updateCharts() {
        this.updateCategoryChart();
        this.updateTrendChart();
        this.updateTopExpensesChart();
        this.updateDailyChart();
    }

    updateCategoryChart() {
        const ctx = document.getElementById('category-chart');
        const categoryData = {};
        
        this.expenses.forEach(e => {
            categoryData[e.category] = (categoryData[e.category] || 0) + e.amount;
        });

        if (this.charts.category) this.charts.category.destroy();

        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(categoryData),
                datasets: [{
                    data: Object.values(categoryData),
                    backgroundColor: [
                        '#ef4444', '#3b82f6', '#f59e0b', '#10b981',
                        '#ec4899', '#6366f1', '#8b5cf6', '#64748b', '#14b8a6'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ₹${value.toFixed(2)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    updateTrendChart() {
        const ctx = document.getElementById('trend-chart');
        const monthlyData = {};

        this.expenses.forEach(e => {
            const month = e.date.substring(0, 7);
            monthlyData[month] = (monthlyData[month] || 0) + e.amount;
        });

        const sortedMonths = Object.keys(monthlyData).sort();
        const last6Months = sortedMonths.slice(-6);

        if (this.charts.trend) this.charts.trend.destroy();

        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last6Months.map(m => {
                    const [year, month] = m.split('-');
                    return new Date(year, month - 1).toLocaleDateString('en-US', 
                        { month: 'short', year: 'numeric' });
                }),
                datasets: [{
                    label: 'Monthly Spending',
                    data: last6Months.map(m => monthlyData[m]),
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => `₹${context.parsed.y.toFixed(2)}`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => '₹' + value
                        }
                    }
                }
            }
        });
    }

    updateTopExpensesChart() {
        const ctx = document.getElementById('top-expenses-chart');
        const sorted = [...this.expenses]
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 10);

        if (this.charts.top) this.charts.top.destroy();

        this.charts.top = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: sorted.map(e => e.name.substring(0, 20)),
                datasets: [{
                    label: 'Amount',
                    data: sorted.map(e => e.amount),
                    backgroundColor: '#8b5cf6',
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                indexAxis: 'y',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => `₹${context.parsed.x.toFixed(2)}`
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => '₹' + value
                        }
                    }
                }
            }
        });
    }

    updateDailyChart() {
        const ctx = document.getElementById('daily-chart');
        const last7Days = {};
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            last7Days[dateStr] = 0;
        }

        this.expenses.forEach(e => {
            if (last7Days.hasOwnProperty(e.date)) {
                last7Days[e.date] += e.amount;
            }
        });

        if (this.charts.daily) this.charts.daily.destroy();

        this.charts.daily = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: Object.keys(last7Days).map(d => 
                    new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                ),
                datasets: [{
                    label: 'Daily Spending',
                    data: Object.values(last7Days),
                    backgroundColor: '#10b981',
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => `₹${context.parsed.y.toFixed(2)}`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => '₹' + value
                        }
                    }
                }
            }
        });
    }

    // ========================================
    // TABS
    // ========================================

    switchTab(tabName) {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        event.target.closest('.tab').classList.add('active');
        document.getElementById(`tab-${tabName}`).classList.add('active');

        if (tabName === 'analytics') {
            setTimeout(() => this.updateCharts(), 100);
        }
    }

    // ========================================
    // MODALS
    // ========================================

    openBudgetModal() {
        document.getElementById('budget-modal').classList.add('active');
        document.getElementById('budget-amount').value = this.getBudgetForMonth(new Date()) || '';
        document.getElementById('budget-amount').focus();
    }

    closeBudgetModal() {
        document.getElementById('budget-modal').classList.remove('active');
    }

    saveBudget() {
        const amount = parseFloat(document.getElementById('budget-amount').value);
        
        if (!amount || amount <= 0) {
            this.showNotification('Please enter a valid budget amount', 'error');
            return;
        }

        this.budget.amount = amount;
        this.budget.monthly[this.getMonthKey(new Date())] = amount;
        this.saveData('budget', this.budget);
        this.closeBudgetModal();
        this.renderAll();
        this.showNotification('Budget updated successfully!', 'success');
    }

    openImportModal() {
        document.getElementById('import-modal').classList.add('active');
    }

    closeImportModal() {
        document.getElementById('import-modal').classList.remove('active');
    }

    // ========================================
    // IMPORT/EXPORT
    // ========================================

    exportData() {
        const data = {
            expenses: this.expenses,
            budget: this.budget,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `expense-tracker-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        
        this.showNotification('Data exported successfully!', 'success');
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (!data.expenses || !Array.isArray(data.expenses)) {
                    throw new Error('Invalid data format');
                }

                if (confirm(`This will import ${data.expenses.length} expenses. Continue?`)) {
                    this.expenses = data.expenses;
                    this.budget = data.budget || { amount: 0 };
                    this.budget.monthly = this.budget.monthly || {};
                    this.saveExpenses();
                    this.saveData('budget', this.budget);
                    this.closeImportModal();
                    this.renderAll();
                    this.showNotification('Data imported successfully!', 'success');
                }
            } catch (error) {
                this.showNotification('Error importing data. Please check the file format.', 'error');
                console.error('Import error:', error);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }

    // ========================================
    // UTILITY FUNCTIONS
    // ========================================

    formatDate(dateStr) {
        return new Date(dateStr).toLocaleDateString('en-IN', { 
            day: 'numeric', 
            month: 'short', 
            year: 'numeric' 
        });
    }

    showNotification(message, type = 'info') {
        const container = document.getElementById('notification-container');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        notification.innerHTML = `
            <span class="notification-icon">${icons[type] || icons.info}</span>
            <span class="notification-message">${message}</span>
        `;

        container.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// ========================================
// INITIALIZE APP
// ========================================

const tracker = new ExpenseTracker();