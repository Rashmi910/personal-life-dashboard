# ⚡ Quick Start Guide - 10 Minutes to Cloud

Get your Daily Dashboard running with cloud sync in just 10 minutes!

---

## 🎯 5-Step Setup

### Step 1: Get Supabase Credentials (2 minutes)

1. Go to [supabase.com](https://supabase.com)
2. Sign up / login
3. Create new project (choose any region)
4. Go to **Settings → API**
5. Copy this information:
   ```
   VITE_SUPABASE_URL = "Project URL" 
   VITE_SUPABASE_ANON_KEY = "anon public" key
   ```

### Step 2: Configure App (1 minute)

1. Open `.env` in your project root
2. Paste your credentials:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
3. Save the file

### Step 3: Create Database (3 minutes)

1. Go back to Supabase
2. Click **SQL Editor** (left sidebar)
3. Click **New Query**
4. Open `SUPABASE_SETUP.sql` in your project
5. Copy **entire contents**
6. Paste into Supabase SQL Editor
7. Click **Run**
8. Wait for ✅ "Success" message

### Step 4: Test Locally (3 minutes)

```bash
# Terminal 1: Start dev server
npm install      # if needed
npm run dev

# Open browser to http://localhost:5173
```

You should see **Auth Screen** (not dashboard!)

### Step 5: Create Account (1 minute)

1. Click **Sign Up**
2. Enter email: `test@example.com`
3. Enter password: `password123`
4. Click **Sign Up**
5. You're logged in! 🎉

---

## 🧪 Quick Test

After creating account:

✅ **Dashboard appears** (you're logged in)
✅ **Your email shown** in header
✅ **Add a habit** using "+ Habit" button
✅ **Logout** (click 🚪 in header)
✅ **Login again** with same email
✅ **Habit still exists** (it's in the cloud!)

---

## 🚀 Deploy to Production

### Option A: Vercel (Recommended, 5 minutes)

```bash
# 1. Push to GitHub
git add .
git commit -m "Add cloud sync"
git push origin main

# 2. Go to vercel.com
# 3. Import GitHub repo
# 4. Add environment variables:
#    VITE_SUPABASE_URL = ...
#    VITE_SUPABASE_ANON_KEY = ...
# 5. Click Deploy
# 6. Done! Visit URL
```

### Option B: Netlify (5 minutes)

```bash
# Similar to Vercel
# 1. Push to GitHub
# 2. Go to netlify.com
# 3. Connect GitHub repo
# 4. Add same environment variables
# 5. Deploy
```

---

## 📚 Next Steps

### Read These Documents (in order):
1. `CLOUD_SETUP_GUIDE.md` - Detailed setup
2. `ARCHITECTURE.md` - How it works
3. `DEPLOYMENT_CHECKLIST.md` - Before going live

### Important Files:
- `src/App.jsx` - Main app (has cloud integration)
- `src/contexts/AuthContext.jsx` - Auth system
- `src/services/cloudService.js` - Cloud operations

### Don't Forget:
- ✅ Keep `.env` safe (don't share credentials)
- ✅ Regular backups (use export button)
- ✅ Test on multiple devices after deployment

---

## ❓ Troubleshooting

### "Missing Supabase env vars"
→ Check `.env` has both variables correctly

### "Auth fails"
→ Go to Supabase > Authentication > Providers > verify Email is enabled

### "Tables don't exist"
→ Run SUPABASE_SETUP.sql again (check for errors)

### "Can't log in on new device"
→ Use same email + password you signed up with

---

## 💾 Your Old Data

### To Keep Your Old Data:
1. Click ⬇ (export) - saves your current habits as JSON
2. Save this file somewhere safe
3. Sign up with new account
4. Click ⬆ (import) - restore from the saved JSON

### Or Start Fresh:
- Just create account and start adding habits

---

## 🔒 Security Notes

- ✅ Passwords encrypted (Supabase handles it)
- ✅ Each user only sees their own data
- ✅ Never share your `.env` file
- ✅ Use strong passwords (8+ characters)

---

## 📊 That's It!

You now have:
- ✅ Cloud data sync
- ✅ Multi-device access
- ✅ Secure authentication
- ✅ Offline capability
- ✅ Production ready

**Total time**: ~10-15 minutes
**Difficulty**: Easy (copy-paste & clicks)
**No coding required** for setup!

---

## 🆘 Need Help?

1. Check browser console: **F12 → Console tab**
2. Check Supabase logs
3. Review `CLOUD_SETUP_GUIDE.md`
4. Check `DEPLOYMENT_CHECKLIST.md`

---

**Happy tracking! 🚀**

---

## Quick Reference

| What | Where |
|------|-------|
| **Setup Guide** | CLOUD_SETUP_GUIDE.md |
| **Architecture** | ARCHITECTURE.md |
| **Deployment** | DEPLOYMENT_CHECKLIST.md |
| **Database SQL** | SUPABASE_SETUP.sql |
| **Full Summary** | CLOUD_CONVERSION_SUMMARY.md |
| **All Files** | FILES_CREATED.md |

---

*Last Updated: July 31, 2026*


