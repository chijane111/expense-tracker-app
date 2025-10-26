// Global variables
let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let monthlyBudget = parseFloat(localStorage.getItem("monthlyBudget")) || 0;

// Utility function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

// Save expenses to localStorage
const saveExpenses = () => {
  // Add unique ID if missing (for older data or robust deletion)
  expenses = expenses.map(expense => expense.id ? expense : { ...expense, id: Date.now() + Math.random() });
  localStorage.setItem("expenses", JSON.stringify(expenses));
  updateDashboard();
  filterExpenses(); // Re-render the list/chart
};

// Save budget to localStorage
const saveBudgetToLocalStorage = () => {
  localStorage.setItem("monthlyBudget", monthlyBudget.toString());
  updateDashboard();
};

// 1. Expense Management
// ----------------------------------------------------------------------

const addExpense = (event) => {
  event.preventDefault();
  const name = document.getElementById("expenseName").value.trim();
  const amount = parseFloat(document.getElementById("expenseAmount").value);
  const category = document.getElementById("expenseCategory").value;
  const date = document.getElementById("expenseDate").value;

  if (!name || isNaN(amount) || amount <= 0 || !category || !date) {
    alert("Please fill in all fields correctly.");
    return;
  }

  const newExpense = {
    id: Date.now(), // Unique ID
    name,
    amount,
    category,
    date,
  };

  expenses.unshift(newExpense); // Add to the start
  saveExpenses();

  // Reset form
  document.getElementById("expenseForm").reset();
  document.getElementById("expenseCategory").value = "";
};

const deleteExpense = (id) => {
  if (confirm("Are you sure you want to delete this expense?")) {
    expenses = expenses.filter(expense => expense.id !== id);
    saveExpenses();
  }
};

const renderExpenseList = (filteredExpenses) => {
  const listContainer = document.getElementById("expenseList");
  const selectedCategory = document.getElementById("filterCategory").value;
  
  const expensesToRender = selectedCategory === 'all' 
      ? filteredExpenses 
      : filteredExpenses.filter(e => e.category === selectedCategory);
      
  // Sort by date descending (most recent first)
  expensesToRender.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (expensesToRender.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🤷‍♂️</div>
        <h3>No expenses found</h3>
        <p>Try changing your filter or add a new expense.</p>
      </div>
    `;
    return;
  }

  listContainer.innerHTML = expensesToRender
    .map(
      (expense) => `
      <div class="expense-item">
        <div class="expense-info">
          <div class="expense-name">
            ${expense.name} 
            <span class="category-badge category-${expense.category}">${expense.category.charAt(0).toUpperCase() + expense.category.slice(1)}</span>
          </div>
          <div class="expense-meta">
            ${new Date(expense.date).toLocaleDateString()}
          </div>
        </div>
        <div style="display:flex; align-items:center;">
          <div class="expense-amount">${formatCurrency(expense.amount)}</div>
          <button class="delete-btn" onclick="deleteExpense(${expense.id})">×</button>
        </div>
      </div>
    `
    )
    .join("");
};

const filterExpenses = () => {
  // The main dashboard stats use all expenses, but the list uses filtered.
  renderExpenseList(expenses); 
};

const scrollToForm = () => {
  document.getElementById("expenseName").focus();
  document.querySelector(".sidebar").scrollIntoView({ behavior: 'smooth' });
};

// 2. Dashboard Statistics & Calculations
// ----------------------------------------------------------------------

const calculateStats = (allExpenses) => {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Timeframes for comparison
  const lastMonth = new Date(currentYear, currentMonth - 1, 1);
  const startOfMonth = new Date(currentYear, currentMonth, 1);
  const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay())); // Sunday start

  let totalExpenses = 0;
  let monthExpenses = 0;
  let lastMonthExpenses = 0;
  let weekExpenses = 0;
  let categoryTotals = { supplies: 0, utilities: 0, rent: 0, marketing: 0, other: 0 };
  
  allExpenses.forEach((expense) => {
    const expenseDate = new Date(expense.date);
    const expenseAmount = expense.amount;
    
    totalExpenses += expenseAmount;
    
    // Current Month Check
    if (expenseDate >= startOfMonth) {
      monthExpenses += expenseAmount;
      
      // Category Totals
      if (categoryTotals.hasOwnProperty(expense.category)) {
        categoryTotals[expense.category] += expenseAmount;
      } else {
        categoryTotals['other'] += expenseAmount; // Fallback
      }
    }
    
    // Last Month Check
    if (expenseDate >= lastMonth && expenseDate < startOfMonth) {
      lastMonthExpenses += expenseAmount;
    }
    
    // Current Week Check (Last 7 days logic used for simplicity)
    // Start of week is dynamically set above.
    if (expenseDate >= startOfWeek) {
      weekExpenses += expenseAmount;
    }
  });
  
  // Calculate Month-over-Month Change
  let monthChange = 0;
  let changeClass = '';
  let changeText = '';

  if (lastMonthExpenses > 0) {
      monthChange = ((monthExpenses - lastMonthExpenses) / lastMonthExpenses) * 100;
  } else if (monthExpenses > 0) {
      // First month with expenses, no comparison
      monthChange = 100;
  }
  
  if (monthExpenses === 0 && lastMonthExpenses === 0) {
      changeText = "Track your spending";
      changeClass = '';
  } else if (monthChange === 0) {
      changeText = "Same as last month";
      changeClass = '';
  } else {
      changeClass = monthChange > 0 ? 'negative' : 'positive';
      const sign = monthChange > 0 ? '+' : '';
      changeText = `${sign}${Math.abs(monthChange).toFixed(0)}% from last month`;
  }

  return {
    totalExpenses,
    monthExpenses,
    weekExpenses,
    lastMonthExpenses,
    monthChange: { text: changeText, class: changeClass },
    categoryTotals,
  };
};

const updateDashboard = () => {
  const stats = calculateStats(expenses);
  
  // 1. Total Expenses
  document.getElementById("totalExpenses").textContent = formatCurrency(stats.totalExpenses);
  document.getElementById("totalChange").textContent = stats.monthChange.text;
  document.getElementById("totalChange").className = `stat-change ${stats.monthChange.class}`;
  
  // 2. Monthly Expenses
  document.getElementById("monthExpenses").textContent = formatCurrency(stats.monthExpenses);
  
  // 3. Weekly Expenses (Last 7 days is now handled by the stat calculation)
  document.getElementById("weekExpenses").textContent = formatCurrency(stats.weekExpenses);

  // 4. Budget
  updateBudgetDisplay(stats.monthExpenses);
  
  // 5. Chart
  renderChart(stats.categoryTotals, stats.monthExpenses);
};

// 3. Budget Management
// ----------------------------------------------------------------------

const openBudgetModal = () => {
  document.getElementById("budgetInput").value = monthlyBudget > 0 ? monthlyBudget : "";
  document.getElementById("budgetModal").style.display = "block";
};

const closeBudgetModal = () => {
  document.getElementById("budgetModal").style.display = "none";
};

const saveBudget = () => {
  const input = document.getElementById("budgetInput").value;
  const newBudget = parseFloat(input);
  
  if (isNaN(newBudget) || newBudget < 0) {
    alert("Please enter a valid positive budget amount.");
    return;
  }
  
  monthlyBudget = newBudget;
  saveBudgetToLocalStorage();
  closeBudgetModal();
};

const updateBudgetDisplay = (currentMonthTotal) => {
  const budgetDisplay = document.getElementById("budgetDisplay");
  const budgetStatus = document.getElementById("budgetStatus");
  const budgetBar = document.getElementById("budgetBar");
  
  budgetDisplay.textContent = formatCurrency(monthlyBudget);
  budgetBar.style.width = '0%';
  budgetBar.style.background = 'linear-gradient(90deg, #10b981, #059669)';

  if (monthlyBudget > 0) {
    const percentage = (currentMonthTotal / monthlyBudget) * 100;
    const remaining = monthlyBudget - currentMonthTotal;
    
    if (percentage >= 100) {
      budgetStatus.textContent = formatCurrency(Math.abs(remaining)) + " OVER Budget! 🚨";
      budgetStatus.className = 'stat-change negative';
      budgetBar.style.width = '100%';
      budgetBar.style.background = 'linear-gradient(90deg, #ef4444, #b91c1c)'; // Red
    } else if (percentage >= 80) {
      budgetStatus.textContent = formatCurrency(remaining) + " Remaining (Near Limit) ⚠️";
      budgetStatus.className = 'stat-change negative';
      budgetBar.style.width = `${Math.min(100, percentage)}%`; // Max out at 100% display
      budgetBar.style.background = 'linear-gradient(90deg, #f59e0b, #d97706)'; // Amber
    } else {
      budgetStatus.textContent = formatCurrency(remaining) + " Remaining 👍";
      budgetStatus.className = 'stat-change positive';
      budgetBar.style.width = `${Math.min(100, percentage)}%`;
    }
  } else {
    budgetStatus.textContent = "Set your budget";
    budgetStatus.className = 'stat-change';
    budgetDisplay.textContent = formatCurrency(0);
  }
};

// 4. Chart Visualization (Bar Chart)
// ----------------------------------------------------------------------

const renderChart = (categoryTotals, currentMonthTotal) => {
  const chartContainer = document.getElementById("chartContainer");
  const categories = ["supplies", "utilities", "rent", "marketing", "other"];
  const categoryLabels = {
    supplies: "Supplies",
    utilities: "Utilities",
    rent: "Rent",
    marketing: "Marketing",
    other: "Other",
  };

  // If no expenses this month, show empty state
  if (currentMonthTotal === 0) {
    chartContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📈</div>
        <h3>No monthly spending data</h3>
        <p>Add an expense this month to see the category breakdown.</p>
      </div>
    `;
    return;
  }
  
  // Find the maximum value for scaling the bars
  const maxTotal = Math.max(...Object.values(categoryTotals));
  
  // Remove empty state and generate chart bars
  chartContainer.innerHTML = categories
    .map((category) => {
      const total = categoryTotals[category];
      // Calculate height as a percentage of the max bar (min 5% if value > 0 for visibility)
      const height = total > 0 ? Math.max(5, (total / maxTotal) * 100) : 0;
      const tooltip = `${categoryLabels[category]}: ${formatCurrency(total)}`;
      
      return `
        <div class="chart-wrapper">
          <div 
            class="chart-bar" 
            style="height: ${height}%;"
            data-tooltip="${tooltip}"
          ></div>
          <div class="chart-label">${categoryLabels[category]}</div>
        </div>
      `;
    })
    .join("");
};

// 5. Modal and Menu Functions
// ----------------------------------------------------------------------

const showHelp = () => {
  document.getElementById("helpModal").style.display = "block";
};

const closeHelp = () => {
  document.getElementById("helpModal").style.display = "none";
};

const showExportMenu = () => {
  const menu = document.getElementById("exportMenu");
  menu.style.display = menu.style.display === "block" ? "none" : "block";
};

// Close the export menu if user clicks outside
document.addEventListener('click', (event) => {
  const exportButton = document.querySelector('.header-actions button:nth-child(2)');
  const exportMenu = document.getElementById('exportMenu');
  
  if (exportMenu && exportMenu.style.display === 'block' && 
      !exportMenu.contains(event.target) && 
      exportButton && !exportButton.contains(event.target)) {
    exportMenu.style.display = 'none';
  }
});

// 6. Export Functions
// ----------------------------------------------------------------------

const downloadFile = (data, filename, type) => {
  const blob = new Blob([data], { type: type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Export as JSON
const exportJSON = () => {
  showExportMenu(); // Close menu
  downloadFile(JSON.stringify(expenses, null, 2), "expenseflow_data.json", "application/json");
};

// Export as CSV
const exportCSV = () => {
  showExportMenu(); // Close menu
  if (expenses.length === 0) {
    alert("No expenses to export!");
    return;
  }

  const header = ["ID", "Name", "Amount", "Category", "Date"];
  const csvRows = expenses.map(e => [
    e.id,
    `"${e.name.replace(/"/g, '""')}"`, // Handle quotes in names
    e.amount,
    e.category,
    e.date
  ].join(','));
  
  const csvContent = [header.join(','), ...csvRows].join('\n');
  downloadFile(csvContent, "expenseflow_report.csv", "text/csv;charset=utf-8;");
};

// Export as PDF
const exportPDF = () => {
  showExportMenu(); // Close menu
  
  if (expenses.length === 0) {
    alert("No expenses to export!");
    return;
  }
  
  // Check if jsPDF is available
  if (typeof window.jspdf === 'undefined') {
    alert("PDF export library is not loaded. Please refresh the page and try again.");
    console.error('jsPDF library not found. Make sure the script tags are in your HTML file.');
    return;
  }
  
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("ExpenseFlow - Business Expense Report", 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Report Date: ${new Date().toLocaleDateString()}`, 14, 28);

    const tableColumn = ["Name", "Category", "Amount (NGN)", "Date"];
    const tableRows = expenses.map(e => [
      e.name,
      e.category.charAt(0).toUpperCase() + e.category.slice(1),
      formatCurrency(e.amount).replace('₦', '').trim(),
      new Date(e.date).toLocaleDateString()
    ]);
    
    const stats = calculateStats(expenses);
    const totals = [
      ["Total Expenses:", "", formatCurrency(stats.totalExpenses).replace('₦', '').trim(), ""],
      ["Monthly Expenses:", "", formatCurrency(stats.monthExpenses).replace('₦', '').trim(), ""],
    ];

    doc.autoTable(tableColumn, tableRows, { startY: 35 });
    
    // Add totals below the table
    const finalY = doc.autoTable.previous.finalY;
    doc.autoTable({
      startY: finalY + 10,
      head: [],
      body: totals,
      theme: 'plain',
      styles: { fontSize: 10 },
      columnStyles: {
        0: { fontStyle: 'bold' },
        2: { fontStyle: 'bold', halign: 'right' }
      }
    });

    doc.save("expenseflow_report.pdf");
  } catch (error) {
    console.error('Error generating PDF:', error);
    alert('Failed to generate PDF: ' + error.message);
  }
};

// Initial load function
const init = () => {
  updateDashboard();
  filterExpenses();
};

window.onload = init;
window.addExpense = addExpense;
window.deleteExpense = deleteExpense;
window.filterExpenses = filterExpenses;
window.scrollToForm = scrollToForm;
window.showHelp = showHelp;
window.closeHelp = closeHelp;
window.showExportMenu = showExportMenu;
window.exportJSON = exportJSON;
window.exportCSV = exportCSV;
window.exportPDF = exportPDF;
window.openBudgetModal = openBudgetModal;
window.closeBudgetModal = closeBudgetModal;
window.saveBudget = saveBudget;