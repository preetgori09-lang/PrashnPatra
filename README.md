# 📝✨ Smart School Exam Paper & Question Bank Generator 🏫

Generate print-ready A4 school exam papers, worksheets, and teacher answer keys in seconds — **works 100% out of the box with NO API key required**, plus optional AI generation! 🚀

---

## 🎯 Why This Exists

Teachers spend hours formatting question papers, aligning marks, translating headers, and typing separate answer keys in MS Word. **Smart Exam Paper Generator** turns any chapter notes, syllabus topic, or textbook PDF into an official, board-style A4 exam paper in under 30 seconds. ⏱️📄

Built for **CBSE**, **ICSE**, and **State Board (Maharashtra & more)** workflows! 🇮🇳

---

## ⚡ Key Features

### 🧠 Dual-Engine Generation (Works With & Without an API Key)
- 🆓 **Instant Zero-Key Mode (No API Key Needed):** Paste any paragraph from textbook notes or use the built-in school question bank to auto-generate MCQs, Fill-in-the-Blanks, True/False, and Short/Long Answer questions—along with an auto-matched Answer Key.
- 🤖 **AI Power Mode (Optional Bring-Your-Own-Key):** Add a free **Google Gemini** or **OpenAI-compatible** API key to generate competency-based questions, HOTS, and case studies directly from a chapter name or uploaded textbook PDF/photo.

### 🌐 Multi-Language & Script Support
- 🇬🇧 **English**
- 🇮🇳 **हिंदी (Hindi)** — Full Devanagari support
- 🇮🇳 **मराठी (Marathi)** — Full Devanagari support with localized exam headers (*इयत्ता, विषय, वेळ, एकूण गुण, अथवा / किंवा*)
- 🔄 **Bilingual Mode**

### 🏫 Built for Whole-School Faculty Collaboration
- 👩‍🏫 **Teacher Profiles:** Tag saved papers and custom questions by Teacher Name, Class (`Class 1–12`), and Department so teachers never overwrite each other's drafts.
- 🗄️ **Persistent Question & Exam Bank:** Local **IndexedDB** storage + 1-click **`.json` Backup/Restore** + optional **Supabase Cloud Sync** so the entire school can build and share a growing question bank.
- ✏️ **Live Inline Editing:** Click any generated question, MCQ option, or mark badge on the A4 preview to edit text, reorder items, shuffle, or regenerate a single question.

### 🖨️ One-Click Official A4 Print & Export
- 📄 **Dedicated `@media print` Styling:** Automatically hides all buttons and sidebars to print a clean, black-and-white A4 school exam sheet.
- 🔑 **Student & Teacher Copies:** Toggle between the **Question Paper** and the **Answer Key & Marking Scheme** (complete with HOD signature lines) in one click.
- 📥 **Export Anywhere:** Save as PDF, download Word-compatible `.doc`, or copy formatted text.

---
We also have a site!
https://prashn-patra.vercel.app/
## 🛠️ Tech Stack

- **Frontend:** ⚛️ React + TypeScript + Vite
- **Styling & Print:** 🎨 Tailwind CSS + Custom `@media print` A4 Rules
- **AI & NLP:** ✨ Google GenAI (`gemini-2.5-flash`) + Client-Side Text-to-Questions Parser
- **Database:** 💾 Browser `IndexedDB` + JSON Export/Import + Optional ⚡ `Supabase` Sync
- **Fonts & Icons:** ✍️ `Noto Serif Devanagari` + 🎯 Lucide React

---

## 🚀 Quick Start (Run Locally)

```bash
# 1️⃣ Clone the repository
git clone https://github.com

# 2️⃣ Navigate into the folder
cd exam-paper-generator

# 3️⃣ Install dependencies
npm install

# 4️⃣ Start the app
npm run dev
```

*(No `.env` or API key is required to start using Instant Zero-Key Mode right away!)* 🎉

---

## 📂 Project Structure

```text
exam-paper-generator/
├── 📁 public/
├── 📁 src/
│   ├── 📁 components/    # Teacher control panel, live A4 preview, question bank modals
│   ├── 📁 utils/         # Zero-key text parser, Gemini API client, print & export helpers
│   ├── 📁 data/          # Offline school question bank & English/Hindi/Marathi templates
│   ├── 📄 App.tsx
│   └── 📄 main.tsx
├── 📄 index.html
├── 📄 package.json
└── 📄 README.md
```

---

## 🤝 Contributing

Have an idea for a new board pattern, subject bank, or question format? Feel free to open an issue or submit a pull request! 💡

---

**Crafted with ❤️ by Preet** — *Empowering teachers, one exam paper at a time.* 🎓✨
