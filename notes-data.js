// SHORT NOTES SETTINGS — edit this file only (notes.html and notes.js never need to be touched).
// After every edit check for a missing comma or quote. Setup steps: NOTES-SETUP.md
// To check that everything is connected, open  notes.html?setup=1  (it shows a green tick for each item).
window.ES_NOTES = {

  // Hours you need to verify a payment / request and email the PDF. Shown to students.
  replyHours: 48,

  // Where students can message you if the PDF does not arrive.
  contactUrl: "https://t.me/emer816",
  contactLabel: "Telegram",

  // Leave both empty to use the UPI id and name from support-data.js.
  upi: "",
  payeeName: "",

  // The private Google Form that receives every order / request (it fills your Google Sheet).
  // Paste the "Get pre-filled link" URL here — NOTES-SETUP.md, step 2 explains how, in 3 minutes.
  form: {
    prefillLink: "https://docs.google.com/forms/d/e/1FAIpQLSd7aXT4KWDr67lzxgolEKQxsIYxFJZDbD8kqQUtXNbk_XsxsQ/viewform?usp=pp_url&entry.1830335982=oid&entry.1041209754=name&entry.1921146991=email&entry.1025202451=contact&entry.1371303597=item&entry.748323557=plan&entry.1381720820=pay&entry.1543202437=utr&entry.2022629464=income&entry.150680465=details"
  },

  // Free / pay-what-you-can requests. Set open:false when this month's free copies are finished, then back to true.
  needBased: {
    open: true,
    closedText: "This month's free copies are finished. They open again next month. You can still get the notes at the student price."
  },

  // ---------------- THE NOTES (add one block per PDF) ----------------
  // id: unique, no spaces.  preview: image in the notes-preview folder (page 1 of the PDF, small size).
  // price.supporter = full price, price.student = student price (rupees).
  // The PDF itself is NEVER uploaded to GitHub — keep it in your private Google Drive and share it after payment.
  products: [
    {
      id: "jam-seq-oneshot",
      title: "Sequences of Real Numbers: One-Shot Notes",
      sub: "IIT JAM Mathematics · Real Analysis · 18 pages (A4)",
      pages: 18,
      preview: "notes-preview/sequence-oneshot.jpg",
      price: { supporter: 25, student: 15 },
      topics: [
        "Convergence, bounded and monotone sequences, Cauchy sequences, Bolzano–Weierstrass, limsup and liminf",
        "Range of a sequence",
        "Limit point and Limit of a Sequence",
        "Subsequences"
      ]
    },
    {
      id: "jam-series-handwritten",
      title: "Infinite Series: Handwritten Notes",
      sub: "IIT JAM Mathematics · Real Analysis · 9 pages (A4)",
      pages: 9,
      preview: "notes-preview/series-oneshot.jpg",
      price: { supporter: 15, student: 10 },
      topics: [
        "Infinite and Telescopic Series and Sequence of Partial sums",
        "All series tests: comparison, ratio, root, Raabe, Gauss, integral, Leibniz, Dirichlet, Abel",
        "Absolute and conditional convergence, rearrangement, Cauchy product",
         "Power series: radius, interval, term-wise calculus, standard expansions, common traps"
      ]
    },
            {
      id: "jam-functions-handwritten",
      title: "Functions and Its Properties",
      sub: "IIT JAM Mathematics · Functions · 14 pages (A4)",
      pages: 14,
      preview: "notes-preview/functions-oneshot.jpg",
      price: { supporter: 25, student: 15 },
      topics: [
        "Functions - Definition, Types, Standard functions with graph, Transformation",
        "Properties, Even and odd, periodicity"
      ]
    }
  ],

  // ---------------- QUESTIONS FOR "I CAN'T AFFORD THIS" ----------------
  // Change only the wording of q and the options. Do NOT change the k values.
  // No documents are asked. Never ask for caste, religion, health or anything else personal.
  needQuestions: [
    { k: "status",  q: "What are you doing right now?",
      opts: ["Class 12", "BSc 1st year", "BSc 2nd year", "BSc 3rd year", "BSc complete / dropper", "MSc", "Other"] },
    { k: "exam",    q: "Which exam are you preparing for?",
      opts: ["IIT JAM", "CUET PG", "TIFR / NBHM / ISI / CMI", "GATE / CSIR NET", "Other"] },
    { k: "earners", q: "How many people earn money in your family?",
      opts: ["0", "1", "2", "3 or more"] },
    { k: "income",  q: "Roughly, your family's total income per month?",
      opts: ["Below ₹10,000", "₹10,000 to ₹20,000", "₹20,000 to ₹40,000", "Above ₹40,000", "Prefer not to say"] },
    { k: "canpay",  q: "What can you pay for these notes?",
      opts: [ { l: "₹0 (free)", v: 0 }, { l: "₹10", v: 10 }, { l: "₹20", v: 20 }, { l: "Student price", v: "student" } ] },
    { k: "reason",  q: "In one or two lines, why do you need these notes?", type: "text", max: 200 }
  ],
  needConfirm: "I have given true information. I understand free copies are limited and meant for students who really need them.",

  // ---------------- FAQ (edit freely) ----------------
  faq: [
    { q: "Are lectures and study material still free?",
      a: "Yes. All lectures, study material, PYQs and mock tests on this website stay free. Short Notes are an optional extra." },
    { q: "Who can get the notes for free?",
      a: "Any student who cannot afford them. Choose \u201cI can\u2019t afford this\u201d and answer a few short questions. No documents and no proof are needed. Free copies are limited each month, so please answer honestly." },
    { q: "How will I get the PDF?",
      a: "After your payment is checked (or your request is approved), the PDF is shared with your email through Google Drive. Please also look in your Spam folder." },
    { q: "I paid but did not get the PDF.",
      a: "Message us with your order ID if you have not received it within the time shown on this page. We will fix it, or refund you." },
    { q: "Can I share or sell the PDF?",
      a: "No. The notes are for your own preparation. Please do not forward or resell them." },
    { q: "Is my information safe?",
      a: "It is used only to check your request and to send the PDF. It stays in a private Google Sheet, is never shown on the website, and is deleted when you ask us to delete it." }
  ]
};
