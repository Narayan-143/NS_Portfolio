# Narayan Sahu – Personal Developer Portfolio

A personal developer portfolio built with **React.js**, **Tailwind CSS**, and **Framer Motion**, showcasing full-stack MERN capabilities, interactive project cards, timeline experiences, technical skill gauges, and smooth organic wave transitions.

---

## 🎨 Brand Design & Color Palette

| Token | Hex Code | Purpose |
|---|---|---|
| **Chocolate Brown** | `#4E342E` | Secondary background, surfaces, borders |
| **Dark Chocolate** | `#1A100D` | Primary deep dark canvas background |
| **Cream** | `#F8F4E7` | Primary text, organic wave divider, About section background |
| **Burnt Orange** | `#CC5500` | Accent color, buttons, monogram, active states |

---

## 🚀 Key Highlights & Architecture

- **Sticky Responsive Navigation**: Features a custom `NS` monogram, active scroll spy, mobile hamburger drawer, and a dedicated **Admin Panel** button positioned at the far right navigating to `/admin`.
- **Hero Section**: Two-column layout with developer badge `</> MERN Stack Developer`, stylized split-colored name (`Narayan` in Cream, `Sahu` in Burnt Orange), introductory summary, MERN technology icons (MongoDB, Express, React, Node), and 3 CTA buttons:
  - *View My Projects* (smooth scroll to `#projects`)
  - *Contact Me* (smooth scroll to `#contact`)
  - *Download Resume* (downloads `resume.pdf`)
- **Profile Image Placeholder**: A custom portrait container with circular burnt-orange background glow, developer silhouette with code badge, and available-for-hire status badge, preserving 4:5 / 1:1 portrait proportions.
- **Hero-to-About Organic Wave Divider**: A smooth SVG wave filled with Cream (`#F8F4E7`) transitioning seamlessly from the dark Hero section directly into the Cream About section with 0 gaps.
- **About Me Section**: Rendered on the Cream background with dark chocolate typography, philosophy, quick stats grid, and core engineering pillar cards.
- **Transition Wave to Projects**: Smooth transition back to dark chocolate surfaces.
- **Projects Section**: Filterable by `All`, `Full Stack`, `Frontend`, and `Backend`, with tech badges, GitHub links, live demo links, and an in-depth architecture modal.
- **Skills Section**: Filterable capability matrix covering Frontend, Backend, Database, and DevOps with proficiency indicators.
- **Career Experience & Education**: Vertical timeline with achievements, metrics, degrees, and verified certifications.
- **Interactive Contact Form**: Client-side validated form with real-time feedback and direct email/phone/social channels.
- **Admin Portal (`/admin`)**: Prepared future destination featuring a security shield badge and planned CMS module roadmap.

---

## 📂 Project Structure

```
portfolio/
├── public/
│   ├── favicon.svg             # Custom NS monogram favicon
│   └── resume.pdf              # Downloadable resume document
├── src/
│   ├── assets/                 # Graphics & static assets
│   ├── components/
│   │   ├── Navbar.jsx          # Sticky header with monogram & admin button
│   │   ├── Hero.jsx            # 2-column hero with 3 CTAs & portrait placeholder
│   │   ├── WaveDivider.jsx     # Cream wave divider (0 gaps)
│   │   ├── About.jsx           # Cream background section with stats & pillars
│   │   ├── Projects.jsx        # Filterable project showcase with detail modal
│   │   ├── Skills.jsx          # Categorized technical skills matrix
│   │   ├── Experience.jsx      # Career timeline with key contributions
│   │   ├── Education.jsx       # Academic background & verified certifications
│   │   ├── Contact.jsx         # Contact cards & interactive form
│   │   └── Footer.jsx          # Branding, quick links, copyright & back-to-top
│   ├── data/
│   │   └── portfolioData.js    # Single source of truth for all content & links
│   ├── pages/
│   │   ├── Home.jsx            # Main single-page portfolio layout
│   │   └── Admin.jsx           # Future admin portal landing page
│   ├── App.jsx                 # React Router configuration
│   ├── main.jsx                # Application entry point
│   └── index.css               # Tailwind CSS & custom scrollbar styles
├── index.html                  # HTML entry point with Google Fonts
├── tailwind.config.js          # Custom color palette & developer patterns
├── vite.config.js              # Vite configuration
└── package.json
```

---

## 🛠️ How to Customize

### 1. Adding Your Real Profile Photo
To display your photograph instead of the placeholder:
1. Place your photo inside `public/` (e.g. `public/profile.jpg`).
2. In `src/components/Hero.jsx`, replace the placeholder silhouette with `<img src="/profile.jpg" alt="Narayan Sahu" className="w-full h-full object-cover rounded-2xl" />`.

### 2. Updating Your Resume PDF
Replace `public/resume.pdf` with your actual PDF resume file, or update `personalInfo.resumeUrl` in `src/data/portfolioData.js`.

### 3. Editing Personal Details, Projects & Links
All portfolio content is centralized in `src/data/portfolioData.js`:
- Contact details (email, phone, location)
- Social links (GitHub, LinkedIn, Twitter, LeetCode)
- Projects, descriptions, and URLs
- Skill levels and categories
- Work experience and education

---

## 💻 Running Locally

### Frontend

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Build production bundle
npm run build

# Preview production build
npm run preview
```

### Backend API (Phase 2 foundation)

The API is an independent Node.js package in server/. The frontend package configuration is unchanged.

```bash
cd server
npm install
# Copy .env.example to .env and set MONGODB_URI, SESSION_SECRET,
# ADMIN_EMAIL, and FRONTEND_ORIGIN before starting the API.
npm run dev
```

The API listens on port 4000 by default. MongoDB credentials belong only in server/.env. To provision the single administrator, run 'npm run create-admin' from server/ in an interactive terminal. See server/README.md for API and security details. The /admin dashboard uses this API to manage the database draft; the public portfolio uses the generated static snapshot after publication and keeps local data as its development or first-deployment fallback.

For a non-default API host, set the frontend build variable VITE_API_BASE_URL to the API base including /api/v1 (for example, http://localhost:4000/api/v1). The admin dashboard uses HTTP-only cookies and does not store session tokens in browser storage.

### Build a published portfolio snapshot

`npm run build` remains a frontend-only Vite build. To fetch the current published portfolio from the public API and include it as `public/published-portfolio.json` before building, set `PUBLISHED_PORTFOLIO_API_BASE_URL` to the API base URL ending in `/api/v1`, then run `npm run build:production:snapshot`. The generated artifact is copied to `dist/published-portfolio.json` by Vite and is ignored by Git.

For a local API, run these commands in PowerShell after starting the backend:

```powershell
$env:PUBLISHED_PORTFOLIO_API_BASE_URL = 'http://localhost:4000/api/v1'
npm run build:production:snapshot
```

If the API returns 404 because no version has ever been published, the regular snapshot build fails. For the intentional first deployment only, use the one-time `--allow-unpublished` option:

```powershell
node scripts/fetch-published-portfolio.js --allow-unpublished
npm run build
```

The script writes an explicit `local-fallback` marker with no fabricated snapshot; the current frontend continues using its existing local portfolio fallback. This option is not part of the recurring production build command, so later missing-publication responses fail instead of silently falling back.

The API base URL is used only by the build script. It must not contain credentials, query parameters, or fragments. No database URI or admin authentication is used by snapshot generation.

### Automatic Vercel deployment

After a publish or rollback commits in MongoDB, the backend stores a deployment intent with the published version. The Node server dispatches that intent to a Vercel Deploy Hook and verifies production by fetching `/published-portfolio.json` from the configured production origin. A hook response means the deployment was accepted; the CMS reports success only after production serves the exact current version.

Create a Deploy Hook in the Vercel project under **Settings → Git → Deploy Hooks**, selecting the production branch. Configure the Vercel project build command as `npm run build:production:snapshot` and set `PUBLISHED_PORTFOLIO_API_BASE_URL` in the Vercel build environment to the public backend API base ending in `/api/v1`.

Set these optional variables in the **backend hosting environment** (for example, Render's service environment settings):

- `VERCEL_DEPLOY_HOOK_URL`: the generated Deploy Hook URL. Treat it as a password. It is stored only by the backend and is never returned or logged.
- `VERCEL_PRODUCTION_URL`: the HTTPS origin of the Vercel production site. The backend uses it to check the served snapshot version.

When either variable is absent, the backend does not claim that production is updated. With no hook URL, publish and rollback continue normally and the CMS shows “Automatic deployment not configured.” If the hook is set but the production URL is absent, the hook can be triggered, but verification remains pending until the backend is restarted with the production URL configured.

The Node backend dispatcher checks for pending work every 10 seconds. Hook failures retry up to five times with exponential delays starting at 30 seconds and capped at 15 minutes; after exhaustion, an authenticated admin can choose **Retry deployment** on the Publishing page. Production verification retries at increasing delays from 30 seconds, capped at 2 minutes, for up to 12 checks before marking the deployment failed. After a version is verified, the backend rechecks production every 2 minutes to detect a late older build taking over the production alias. Pending work is stored in MongoDB and is recovered after backend restarts. On a sleeping free backend, timers pause while the process is asleep; recovery resumes when the service next starts or wakes for a request. Verification requests use cache-busting and no-cache headers, then compare the returned artifact version to the current MongoDB publication version. Cache-busting headers do not guarantee every CDN will bypass all cache layers; each verification relies on the version in the returned artifact, and an outdated result causes reconciliation rather than success.
