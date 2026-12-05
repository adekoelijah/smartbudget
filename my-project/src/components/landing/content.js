// Every claim on the landing page. Keep each one true of the code as it is today:
// SmartBudget records money, it does not hold or move it.

export const NAV_LINKS = Object.freeze([
  { id: "money", label: "How money works" },
  { id: "product", label: "Product" },
  { id: "security", label: "Security" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "Questions" },
]);

// Short facts under the hero. Each is covered in more detail further down.
export const FACTS = Object.freeze([
  { icon: "bank", title: "Not connected to your bank", text: "Nothing here can debit you." },
  { icon: "naira", title: "Exact to the kobo", text: "Totals come from what you record." },
  { icon: "devices", title: "Sign devices out", text: "See every active session." },
  { icon: "report", title: "Take your records with you", text: "Download CSV or PDF." },
]);

export const MONEY_STEPS = Object.freeze([
  { title: "Money reaches you", where: "In your bank or in cash", text: "Salary, transfers and sales arrive where they always have." },
  { title: "You record it", where: "In SmartBudget", text: "Add each income and expense with an amount, a category and a date." },
  { title: "The sums are done", where: "In SmartBudget", text: "Budgets show what is left. Goals show how much you must set aside to finish on time." },
  { title: "You move the money", where: "In your bank", text: "Put savings aside yourself, then record it on the goal. Take it out and record that too." },
]);

export const EXAMPLE = Object.freeze({ income: 480000, expenses: 225500, setAside: 135000 });

export const DOES = Object.freeze([
  "Keeps a record of income, expenses and savings",
  "Compares spending with the limits you set",
  "Shows what each goal still needs",
  "Keeps a history when you undo a savings entry",
]);

export const DOES_NOT = Object.freeze([
  "Hold or invest your money",
  "Debit your bank account or card",
  "Ask for your bank login",
  "Run saving plans on a timer",
]);

export const TOUR = Object.freeze([
  {
    id: "dashboard",
    label: "Overview",
    title: "Your position on one screen",
    image: "/landing/dashboard.jpg",
    phoneImage: "/landing/dashboard-phone.jpg",
    points: ["Income, expenses and what is left for the period you pick", "Cash flow and spending by category", "Your budgets for this month beside it"],
  },
  {
    id: "transactions",
    label: "Transactions",
    title: "Every naira, written down",
    image: "/landing/transactions.jpg",
    phoneImage: "/landing/transactions-phone.jpg",
    points: ["Add, correct or delete income and expenses", "Search and filter by type, category and date", "Download the list you are looking at as CSV or PDF"],
  },
  {
    id: "budgets",
    label: "Budgets",
    title: "Limits that show what is left",
    image: "/landing/budgets.jpg",
    phoneImage: "/landing/budgets-phone.jpg",
    points: ["Set a monthly limit for each category", "Spending is added up from your transactions", "See what is left, in total and per remaining day"],
  },
  {
    id: "goals",
    label: "Savings goals",
    title: "Targets with honest progress",
    image: "/landing/goals.jpg",
    phoneImage: "/landing/goals-phone.jpg",
    points: ["Give each goal an amount and a date", "Record money you add or withdraw, and undo mistakes", "See the monthly amount needed to finish on time"],
  },
  {
    id: "reports",
    label: "Reports",
    title: "One period against another",
    image: "/landing/reports.jpg",
    phoneImage: "/landing/reports-phone.jpg",
    points: ["Pick a week, a month, a year or your own dates", "See which categories rose or fell", "Download the report as PDF or CSV"],
  },
]);

export const TOOLS = Object.freeze([
  { icon: "plan", title: "Saving plans", text: "Choose an amount and how often, and see whether it reaches your target date." },
  { icon: "forecast", title: "Goal forecast", text: "Try a different monthly amount and see how the finish date changes." },
  { icon: "shield", title: "Emergency fund", text: "Work out how many months of essential expenses your savings would cover." },
  { icon: "report", title: "Reports", text: "Compare periods category by category, and download the result as PDF or CSV." },
]);

export const SECURITY = Object.freeze([
  { icon: "key", title: "Passwords are never stored as text", text: "They are hashed before they are saved." },
  { icon: "mail", title: "Email is confirmed first", text: "Accounts created with a password must confirm the address before signing in. You can also use Google." },
  { icon: "devices", title: "You control your sessions", text: "See where you are signed in and sign devices out. Changing your password signs out all of them." },
  { icon: "bank", title: "No banking credentials", text: "SmartBudget has no field for a bank password or card number, because it never touches your account." },
]);

export const FREE_PLAN = Object.freeze([
  "Transactions with CSV and PDF export",
  "Category budgets",
  "Savings goals with add, withdraw and history",
  "Saving plans, forecasts and emergency fund",
  "Reports for any period, with PDF and CSV",
]);

export const QUESTIONS = Object.freeze([
  { question: "Can SmartBudget take money from my bank account?", answer: "No. It is not connected to any bank or card, and nothing in it can debit you." },
  { question: "Then where are my savings?", answer: "Wherever you put them: a savings account, a wallet or cash. SmartBudget keeps the record of how much you have set aside for each goal." },
  { question: "What happens when a saving plan is due?", answer: "Nothing runs by itself. A plan records what you intend to save so you can see whether it is enough. You move the money and add it to the goal." },
  { question: "What if I record the wrong amount on a goal?", answer: "Open the goal's history and undo the entry. It stays in the history marked as undone, and the total is corrected." },
  { question: "Can I correct or remove a transaction?", answer: "Yes. Edit or delete it on the Transactions page, and your totals and budgets are worked out again." },
  { question: "Which currency does it use?", answer: "Transactions and recorded savings are in naira." },
  { question: "Can I link my bank later?", answer: "Bank linking is not available today. Until it is, everything is recorded by you." },
]);

export const VIDEO = Object.freeze({
  src: "/landing/tour.webm",
  poster: "/landing/video-poster.jpg",
  // The same words as the captions in the recording.
  scenes: Object.freeze([
    "See what came in, what went out and what is left.",
    "Record each transaction yourself.",
    "Budgets show how much remains in each category.",
    "Add money to a goal after you set it aside.",
    "Reports compare one period with another.",
    "SmartBudget keeps the record. Your money stays with you.",
  ]),
});
