# FamilyVault

**Your Family's Digital Memories, Safely in One Place.**

FamilyVault is a full-stack family digital storage platform for organizing, storing, and selectively sharing documents, photos, videos, music, and other family files.

---




## Developer

**Mandela Gewado**  
Full-Stack Developer & Creator of FamilyVault

- Website: https://mande25.site.je
- Email: mgewado@gmail.com
- Telegram: https://t.me/mande96
- WhatsApp: https://wa.me/251989934325
- Phone: +251 989 934 325

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js, React 18, TypeScript |
| Styling | Tailwind CSS 4, Lucide Icons |
| Forms | React Hook Form + Zod |
| Database | PostgreSQL via Prisma ORM |
| Auth | Email/password + custom sessions |
| Storage | S3-compatible private object storage |
| Email | Resend or SMTP |

---

## Prerequisites

- Node.js 20 LTS or later and npm
- PostgreSQL 14 or later
- S3-compatible storage for uploads (optional for browsing locally)
- A mail provider for real verification/reset emails (optional locally)

---

## Run locally on Windows


Edit `.env.local` and point `DATABASE_URL` at a local PostgreSQL database. For example:

```dotenv
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/familyvault?schema=public"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Create an empty database named `familyvault` in PostgreSQL (for example, from `psql`, run `CREATE DATABASE familyvault;`), then run:

```powershell
cd "C:\Users\user\Desktop\Family 
website\familyvault"
cd "C:\Users\user\Desktop\Family website\familyvault"
dir package.json
npm run dev



npx prisma generate
npx prisma migrate dev --name init
npm run dev

npx prisma studio
```

Open https://familyvault-wheat.vercel.app/. Leave `EMAIL_PROVIDER` blank while developing: verification and password-reset emails are printed to the server terminal, including their links. File uploads require an S3-compatible bucket, `S3_*` settings, and bucket CORS allowing `PUT` requests from `https://familyvault-wheat.vercel.app/`; the rest of the site can run without them.

---

## Environment Variables

See `.env.example` for the full list.

**Required for database-backed features:**
- `DATABASE_URL` — PostgreSQL connection string

**Required for file uploads/downloads:**
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

**Optional email delivery:** Set `EMAIL_PROVIDER=resend` with `RESEND_API_KEY`, or `EMAIL_PROVIDER=smtp` with the SMTP settings. Leave it blank for local terminal previews. After deployment, set `NEXT_PUBLIC_APP_URL` to the public site URL.

**Google sign-in:** Configure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then set `GOOGLE_AUTH_REDIRECT_URI` to the exact callback URL (for local development: `http://localhost:3000/api/auth/google/callback`). Add that URL to the Google Cloud OAuth client's authorized redirect URIs. Google Drive storage continues to use its separate `GOOGLE_REDIRECT_URI` callback. Google sign-in only requests OpenID, email, and profile scopes.

---

## Database

This project uses Prisma with PostgreSQL.

```bash
# Generate client after schema changes
npx prisma generate

# Apply migrations
npx prisma migrate dev

# Open Prisma Studio (visual DB browser)
npx prisma studio
```

---

## Production build

```bash
npm run build
npm start
cd "C:\Users\user\Desktop\Family website\familyvault"
```

Before deploying, configure a production PostgreSQL database, private S3-compatible bucket, and working email provider. Set `NEXT_PUBLIC_APP_URL` to the HTTPS site URL and keep credentials in your hosting provider's secrets/environment variables, not in source control. Run `npx prisma migrate deploy` against the production database before starting the application.

### Recommended providers:
- **Hosting:** Vercel, Railway, Render, or any Node.js host
- **Database:** Supabase, Railway, Neon, or any managed PostgreSQL
- **Storage:** Cloudflare R2 (generous free tier), AWS S3, DigitalOcean Spaces
- **Email:** Resend (free tier: 3,000 emails/month)

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # Sign in, register, password reset, verification
│   ├── (dashboard)/     # User dashboard + admin panel
│   ├── (public)/        # Public website pages
│   └── api/             # All backend API routes
├── components/
│   ├── dashboard/       # Dashboard UI components
│   ├── layout/          # Header, Footer
│   └── providers/       # Theme provider
├── lib/
│   ├── auth.ts          # Session & auth helpers
│   ├── db.ts            # Prisma client
│   ├── email.ts         # Email helpers
│   └── storage.ts       # S3 storage helpers
prisma/
└── schema.prisma        # Full database schema
```

---

## Features

- ✅ Email/password registration and sign-in
- ✅ Email verification and password reset flows
- ✅ Private S3-compatible file storage endpoints
- ✅ File and folder management screens
- ✅ Contact form submissions
- ✅ Responsive public pages and theme switching

---

## Security Checklist

- [x] Passwords hashed with bcrypt (cost 12)
- [x] Session tokens are httpOnly, secure cookies
- [x] Server-side authorization on every protected endpoint
- [x] File access requires ownership or explicit share permission
- [x] Password reset tokens are single-use and time-limited (1 hour)
- [x] Email verification tokens expire in 24 hours
- [x] Storage quota enforced on every upload
- [x] Admin endpoints require ADMIN or SUPER_ADMIN role
- [x] All inputs validated with Zod on the server
- [x] Files stored in private S3 bucket (no public URL)
- [x] Signed download URLs expire in 5 minutes
- [ ] HTTPS — configure on your hosting provider
- [ ] Rate limiting — add middleware (e.g., Upstash Ratelimit)
- [ ] Malware scanning — integrate ClamAV or similar

---

## Known Limitations & Future Improvements

- Google sign-in and registration use the existing FamilyVault Prisma account and session system. Google Drive storage authorization remains a separate flow.
- Email delivery requires a real provider in production; local development prints message links to the server terminal.
- File upload/download requires an S3-compatible service configured with the `S3_*` variables.
- Family management and several secondary media/sharing/admin screens are not yet fully connected to the database.
- Rate limiting middleware not yet implemented
- Multipart upload UI (chunked) not yet implemented
- ZIP download of multiple files not yet implemented
- Real-time notifications (WebSocket) not yet implemented
- Mobile app (React Native) — future consideration

---

## Backup & Recovery

- Configure automated database backups on your PostgreSQL provider
- Enable S3 bucket versioning for file recovery
- Test restoration procedures periodically
- Document backup schedules and retention periods

---

## License

Private project — all rights reserved.  
Developed by Mandela Gewado · https://mande25.site.je
