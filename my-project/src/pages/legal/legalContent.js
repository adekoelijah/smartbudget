// Text of the privacy policy and terms. Statements about the app describe what the code does:
// update them when it changes. Legal wording needs a lawyer's review.

// Fill these in, then set `reviewed` once a lawyer has approved the text. Until then both pages say "Draft".
export const OPERATOR = Object.freeze({
  name: "",
  contactEmail: "",
  jurisdiction: "",
  reviewed: false,
});

export const LAST_UPDATED = "5 December 2026";

export const isDraft = (operator = OPERATOR) => !(operator.name && operator.contactEmail && operator.jurisdiction && operator.reviewed);

const operatorName = OPERATOR.name || "the operator of SmartBudget (name to be published)";
const contact = OPERATOR.contactEmail ? `Write to ${OPERATOR.contactEmail}.` : "A contact address will be published here before launch.";
const jurisdiction = OPERATOR.jurisdiction || "a jurisdiction to be confirmed";

export const PRIVACY = Object.freeze({
  title: "Privacy policy",
  summary: "What SmartBudget keeps about you, why, who handles it and what you can do.",
  sections: [
    {
      id: "who",
      title: "Who is responsible",
      paragraphs: [`SmartBudget is run by ${operatorName}. It keeps budgeting and savings records. It is not a bank and does not hold or move money.`],
    },
    {
      id: "collected",
      title: "What we keep",
      list: [
        "Account details: your name, email address and a hashed form of your password. If you use Google, your name, email address and profile picture link from Google.",
        "Your records: transactions, budgets, savings goals, plans and entries, notifications and settings.",
        "Sign-in details: the time, IP address and browser of your sessions and latest sign-in.",
        "Server logs: IP address, browser and the address requested. One-time links are hidden in them.",
        "Bank statements, only if you upload one: the file, and the password of a protected PDF, are used in memory and not stored. Digit runs of seven or more, such as account numbers, are masked. Only the transactions you choose to import are saved, including their descriptions, which may name other people.",
      ],
      paragraphs: ["We do not ask for your bank login, bank PIN or card numbers, and the app has no advertising or analytics trackers."],
    },
    {
      id: "why",
      title: "Why we use it",
      list: [
        "To show you your records and the totals, reports and forecasts built from them.",
        "To sign you in, keep your account secure and tell you about events such as a new device or a changed password.",
        "To send email needed to run your account: verification, password reset and security alerts.",
      ],
    },
    {
      id: "others",
      title: "Who else handles it",
      list: [
        "The companies that host the app and its database.",
        "Resend, which delivers our email.",
        "Google, only if you choose to sign in with Google.",
        "WhatsApp, only if you choose “Ask an expert”. It opens with your totals for the period filled in, and nothing is sent unless you send it.",
      ],
      paragraphs: ["SmartBudget has no feature that sells your records or shares them for advertising. Some of these companies may process data outside your country."],
    },
    {
      id: "browser",
      title: "Cookies and browser storage",
      list: [
        "A sign-in cookie that scripts cannot read, kept for up to 30 days.",
        "A short-lived cookie that protects Google sign-in, kept for 10 minutes, and a matching note in the open tab.",
        "Your sign-in token and basic profile in the browser's local storage, removed when you sign out.",
      ],
      paragraphs: ["These are needed for the app to work. There are no advertising cookies."],
    },
    {
      id: "retention",
      title: "How long we keep it",
      paragraphs: [
        "Your account and records are kept while your account exists. Session records are removed after they expire, within about 30 days. Password reset links last 30 minutes and verification links 24 hours.",
        "You can delete transactions, budgets and notifications. Savings entries are not erased: undoing one adds a reversing entry so the history stays complete.",
      ],
    },
    {
      id: "choices",
      title: "Your choices and rights",
      list: [
        "See and correct your profile in Settings.",
        "Download your transactions and reports as CSV or PDF.",
        "See where you are signed in and sign devices out.",
        "Ask for a copy of your data, its correction or the deletion of your account. The app cannot yet delete an account itself, so ask us.",
      ],
      paragraphs: [`If you are in Nigeria, the Nigeria Data Protection Act 2023 gives you rights over your personal data, including the right to complain to the Nigeria Data Protection Commission. ${contact}`],
    },
    {
      id: "security",
      title: "Security",
      paragraphs: ["Passwords are hashed before they are saved, repeated wrong passwords pause sign-in, and changing your password signs out every device. No online service can promise perfect security."],
    },
    {
      id: "changes",
      title: "Changes and contact",
      paragraphs: [`When this policy changes, the date at the top changes with it. ${contact}`],
    },
  ],
});

export const TERMS = Object.freeze({
  title: "Terms of use",
  summary: "The rules for using SmartBudget.",
  sections: [
    {
      id: "agreement",
      title: "These terms",
      paragraphs: [`These terms are between you and ${operatorName}. By creating an account or using SmartBudget you accept them. If you do not, please do not use it.`],
    },
    {
      id: "service",
      title: "What SmartBudget does",
      paragraphs: ["SmartBudget records income, spending, budgets and savings goals that you enter or import from a bank statement file, and calculates totals, reports, forecasts and saving suggestions from them."],
      list: [
        "It is not a bank, and does not hold, invest or move money.",
        "It does not connect to your bank account.",
        "Saving plans do not run by themselves. You move the money and record it.",
      ],
    },
    {
      id: "advice",
      title: "Not financial advice",
      paragraphs: ["Figures, forecasts and suggestions depend on what you enter and on simple assumptions. They are not financial, tax, legal or investment advice, and results may differ."],
    },
    {
      id: "account",
      title: "Your account",
      list: [
        "You must be at least 18 years old.",
        "Give accurate details and an email address you control.",
        "Keep your password private and tell us if you think someone else has used your account.",
        "You are responsible for what is done with your account.",
      ],
    },
    {
      id: "use",
      title: "Acceptable use",
      list: [
        "Do not use SmartBudget to break the law.",
        "Do not try to reach another person's account or data.",
        "Do not probe, overload or disrupt the service.",
      ],
    },
    {
      id: "records",
      title: "Your records",
      paragraphs: ["The records you enter or import remain yours. Upload only statements you are entitled to use. You allow us to store and process them to provide the service. Keep your own copies of anything important: you can download them as CSV or PDF."],
    },
    {
      id: "availability",
      title: "Availability and price",
      paragraphs: ["SmartBudget is currently free. It may change, be interrupted or stop. We will not start charging you without telling you first and getting your agreement."],
    },
    {
      id: "ending",
      title: "Ending your use",
      paragraphs: ["You may stop at any time and ask us to delete your account. We may suspend an account that breaks these terms or puts others at risk."],
    },
    {
      id: "liability",
      title: "Responsibility for loss",
      paragraphs: ["The service is provided as it is. As far as the law allows, we are not responsible for indirect loss, or for decisions made from figures in the app. Nothing here removes rights that the law does not allow to be removed."],
    },
    {
      id: "law",
      title: "Law, changes and contact",
      paragraphs: [`These terms are governed by the law of ${jurisdiction}. When they change, the date at the top changes with them. ${contact}`],
    },
  ],
});
