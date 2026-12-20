# KNOWVERSE

> Discover something new. Understand something deeper. Think differently every day.

**KNOWVERSE** is a daily knowledge discovery platform designed to make intellectual growth a lasting habit. It centers primarily on **English Language & Linguistics** (via *The Linguist's Corner*) while spanning literature, science, history, philosophy, economics, and arts & culture—with thoughtful attention to African and Ghanaian contexts alongside global knowledge.

---

## Features

- **Daily Discovery Engine**: Introduces a structured daily concept containing:
  - Title, category, reading time, and difficulty level
  - Pronunciation (IPA) and etymology (when relevant)
  - Clear core concept, deep explanation, interesting example, and real-world application
  - *Did You Know?*, *Why It Matters*, and scholarly epistemic notes
  - Further exploration prompts and verifiable references
- **The Linguist's Corner**: Prioritizes English language and linguistics discoveries such as semantic satiation, auto-antonyms, eggcorns, capitonyms, garden-path sentences, heteronyms, conversational implicature, and mondegreens.
- **Interactive Reading & Study Tools**:
  - **Listen / Stop** read-aloud audio and IPA pronunciation playback (Web Speech API)
  - **Reading progress bar**, larger text toggle, and quick section jump links
  - **Explain It Again**: Re-explains any concept in plain everyday language with an analogy and common misconception
  - **Go Deeper**: Provides advanced academic analysis, key terms, open questions, and scholarly readings
  - **Compare Concepts**: Side-by-side synthesis of two discoveries highlighting parallels, differences, and conceptual bridges
  - **Test Your Knowledge**: Mixed quizzes (multiple choice, true/false, fill-in-the-blank with hints) plus on-demand fresh practice quizzes
  - **Spaced-Repetition Flashcards**, **Personal Notes**, **Saved Bookmarks**, and **Shareable Links**
- **Progress, Streaks & Badges**: Daily reading goal tracking, streak counter, and intellectual achievement badges.
- **Dedicated Account & Settings Views**:
  - **Account**: Google Sign-In, display name, cloud sync status, and personal metrics (with automatic guest `localStorage` fallback when signed out)
  - **Settings**: Light / Dark / System appearance, daily discovery & evening review reminders (with test notification), preferred categories, and daily goal configuration
- **On-Demand Discovery Generation**: Generate new structured discoveries across any discipline via server-side Gemini API endpoints.

---

## Knowledge Categories

| Code | Category | Highlights |
| --- | --- | --- |
| **A** | **English Language & Linguistics** *(Primary)* | Word origins, unusual linguistic phenomena, syntax, semantics, pragmatics, phonetics, morphology, sociolinguistics, historical English |
| **B** | **Literature & Literary Studies** | Literary theories, devices, movements, African & Ghanaian literature, characterisation, poetry & prose |
| **C** | **Science & Technology** | Physics, chemistry, biology, astronomy, AI, computer science, neuroscience, environmental science |
| **D** | **History & Civilisation** | Ancient civilisations, African & Ghanaian history, world history, historical discoveries & misconceptions |
| **E** | **Philosophy & Critical Thinking** | Philosophical concepts, logical fallacies, cognitive biases, ethical dilemmas, paradoxes |
| **F** | **Economics, Business & Society** | Economic theories, financial literacy, entrepreneurship, political science, sociology |
| **G** | **Arts, Culture & General Knowledge** | Music, film, visual arts, cultural practices, geography, architecture, everyday phenomena |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express 4 (`server.ts`)
- **AI Integration**: `@google/genai` (server-side only via `/api/*` routes)
- **Authentication & Database**: Firebase Authentication (Google Sign-In) and Cloud Firestore with `firestore.rules`
- **Local Fallback**: Browser `localStorage` for guest reading state, preferences, notes, bookmarks, and flashcards

---

## Project Structure

```text
├── server.ts                  # Express server, Vite dev middleware, and /api/* routes
├── api-core/
│   └── discover.ts            # Shared server-side Gemini API handlers
├── netlify.toml               # Netlify build, esbuild functions, and /api/* redirects
├── netlify/
│   └── functions/
│       └── api.ts             # Netlify serverless function serving all /api/* routes
├── index.html                 # HTML entry point and Google Fonts
├── metadata.json              # App name, description, and capability metadata
├── firestore.rules            # Cloud Firestore security rules
├── firebase-blueprint.json    # Firestore schema blueprint
├── security_spec.md           # Security design notes
├── .env.example               # Required environment variable template
└── src/
    ├── App.tsx                # Top-level routing, navigation, state, and sync orchestration
    ├── main.tsx               # React entry point wrapped in ErrorBoundary
    ├── index.css              # Tailwind v4 theme, dark mode variant, and editorial styles
    ├── types.ts               # Shared TypeScript interfaces and view types
    ├── components/
    │   ├── AccountView.tsx
    │   ├── CategoryVisual.tsx
    │   ├── DiscoveryCard.tsx
    │   ├── DiscoveryReader.tsx
    │   ├── ErrorBoundary.tsx
    │   ├── FlashcardsDeck.tsx
    │   ├── GenerateDiscoveryModal.tsx
    │   ├── MyLearningView.tsx
    │   ├── QuizPanel.tsx
    │   └── SettingsView.tsx
    ├── data/
    │   ├── badges.ts
    │   ├── categories.ts
    │   └── seedDiscoveries.ts
    └── lib/
        ├── api.ts             # Client wrappers for /api/discover/* endpoints
        ├── firebase.ts        # Firebase SDK initialization, Auth, and Firestore helpers
        └── notifications.ts   # Browser notification permission and reminder scheduling
```

---

## API Endpoints

All AI calls run server-side (via `server.ts` locally / in Cloud Run, and via `netlify/functions/api.ts` on Netlify) using `GEMINI_API_KEY`:

- `GET /api/health` — Server health check
- `GET /api/readme/download` — Download `README.md`
- `POST /api/discover/generate` — Generate a new structured discovery with a 3-question quiz
- `POST /api/discover/explain` — Produce a plain-language *Explain It Again* summary
- `POST /api/discover/deeper` — Produce an advanced *Go Deeper* academic breakdown
- `POST /api/discover/compare` — Compare two discoveries across parallels and differences
- `POST /api/discover/quiz` — Generate 3 fresh comprehension questions for a discovery

---

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"
```

- `GEMINI_API_KEY` — Required for server-side discovery generation, explanations, comparisons, and quizzes.
- `APP_URL` — Public URL where the app is hosted.

> Firebase client configuration lives in `firebase-applet-config.json`. Review and test `firestore.rules` before sharing your deployment broadly.

---

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the development server** (runs Express + Vite middleware on port `3000`)
   ```bash
   npm run dev
   ```

3. **Type-check**
   ```bash
   npm run lint
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

5. **Run the production server**
   ```bash
   npm start
   ```

---

## Deploying on Netlify

The repository includes `netlify.toml` and `netlify/functions/api.ts` so all `/api/*` endpoints (*Explain It Again*, *Go Deeper*, *Compare Concepts*, *Generate Discovery*, *Practice Quiz*, and *README Download*) work automatically on Netlify:

1. Connect the GitHub repository to Netlify (build command `npm run build`, publish directory `dist`).
2. Go to **Site configuration → Environment variables** and add:
   - `GEMINI_API_KEY` — your Gemini API key.
3. Trigger a new deploy so Netlify bundles `netlify/functions/api.ts` with `GEMINI_API_KEY` available.
4. For **Google Sign-In**, add your Netlify domain (e.g., `your-site.netlify.app`) in **Firebase Console → Authentication → Settings → Authorized domains**.

---

## License

Private project.
