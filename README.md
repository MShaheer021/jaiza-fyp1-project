# Jaiza Frontend

Jaiza is a responsive, frontend-only prototype for hyperlocal business discovery and verified community reviews. The interface follows the supplied Jaiza UI screens and FYP requirements.

## Main features

- Radius-based local business discovery with synchronized list and demonstration map
- Business category, text, and distance filtering
- Business profiles with trust score, verified status, ratings, reviews, saving, and claim actions
- User sign-in and registration with client-side validation
- Role-based demo sessions for users, business owners, and administrators
- AI-assisted review risk simulation and moderation states
- Three-step business registration and ownership verification flow
- User, owner, and administrator dashboards
- Review moderation and business verification queues
- Local Storage persistence
- Framer Motion and CSS transitions with reduced-motion support
- Responsive layouts for mobile, tablet, desktop, and wide screens

## Technology stack

- Create React App / `react-scripts`
- React 18 and JavaScript
- React Router DOM
- CSS Modules
- Tailwind CSS utilities
- Bootstrap 5
- Framer Motion
- React Icons
- Local Storage

## Folder structure

```text
public/assets/          Local images, icons, and fonts
src/components/        Reusable common, layout, form, card, and section components
src/pages/             Route-level screens
src/routes/            Central route configuration
src/data/              Sample businesses and reviews
src/context/           Shared application state
src/services/          Review risk simulation
src/utils/             Local Storage helpers
src/constants/         Storage keys
```

## Installation

```bash
npm install
npm start
npm run build
```

## Demo credentials

| Role | Email | Password |
|---|---|---|
| User | `user@jaiza.pk` | `User123!` |
| Owner | `owner@jaiza.pk` | `Owner123!` |
| Admin | `admin@jaiza.pk` | `Admin123!` |

## Routes

- `/` — business discovery and radius map
- `/business/:businessId` — business profile
- `/write-review?business=:businessId` — review submission
- `/sign-in` — sign in
- `/sign-up` — user registration
- `/business/register` — three-step business registration
- `/business/:businessId/claim` — claim entry screen
- `/user/dashboard` — user dashboard
- `/owner/dashboard` — owner dashboard
- `/admin/dashboard` — administrator overview
- `/admin/reviews` — review moderation queue
- `/admin/business-verifications` — ownership verification queue
- `/help` — help page
- `*` — Not Found page

## Local Storage keys

- `jaiza_users` — demo and registered users
- `jaiza_session` — active simulated login session
- `jaiza_reviews` — seeded and submitted reviews, AI flags, and moderation status
- `jaiza_favourites` — saved business IDs
- `jaiza_businesses` — local business dataset
- `jaiza_claims` — submitted business registration and verification records
- `jaiza_settings` — reserved for user preferences

Storage parsing is fault-tolerant. Missing or corrupted values fall back to seed data.

## Replacing sample data

Edit `src/data/businesses.js` and `src/data/reviews.js`. Clear the related Local Storage keys after changing seed data so the new records are loaded.

## Replacing placeholder images

Replace the SVG files in `public/assets/images/` and update each business `image` path in `src/data/businesses.js`. Keep consistent aspect ratios and descriptive alt text.

## Important notes

- The map is a local visual simulation because this project is static and does not call external map APIs.
- Google and Facebook authentication buttons are visual placeholders; real OAuth needs a backend and provider credentials.
- File uploads store only browser-provided metadata such as the selected filename. Local Storage is not appropriate for persisting full files.
- AI review analysis is a transparent client-side demonstration, not a trained production classifier.
- Administrator Users, Reports, and Settings navigation items are visual placeholders for future modules.
