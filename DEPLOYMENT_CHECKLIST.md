# 🚀 Deployment & Rollout Checklist

## Pre-Launch Checklist

### Step 1: Supabase Setup (20 minutes)
- [ ] Created Supabase account at supabase.com
- [ ] Created new project
- [ ] Copied Project URL from Settings > API
- [ ] Copied anon key from Settings > API
- [ ] Added VITE_SUPABASE_URL to `.env`
- [ ] Added VITE_SUPABASE_ANON_KEY to `.env`
- [ ] Verified `.env` is not committed to git

### Step 2: Database Setup (10 minutes)
- [ ] Opened Supabase SQL Editor
- [ ] Created new query
- [ ] Copied entire contents of `SUPABASE_SETUP.sql`
- [ ] Pasted into SQL Editor
- [ ] Clicked "Run" button
- [ ] Verified no errors appeared
- [ ] Checked Table Editor has all 6 tables:
  - [ ] habits
  - [ ] completions
  - [ ] expenses
  - [ ] incomes
  - [ ] todos
  - [ ] tasks

### Step 3: Authentication Setup (5 minutes)
- [ ] Opened Authentication section in Supabase
- [ ] Clicked Providers
- [ ] Verified Email provider is enabled
- [ ] Clicked Save

### Step 4: Local Testing (15 minutes)
- [ ] Ran `npm install` (if needed)
- [ ] Ran `npm run dev`
- [ ] Opened http://localhost:5173
- [ ] Saw Auth Screen (not dashboard)
- [ ] Clicked "Sign Up"
- [ ] Entered test email (e.g., test@example.com)
- [ ] Entered test password
- [ ] Clicked "Sign Up" button
- [ ] Successfully logged in
- [ ] Saw dashboard with user email in header
- [ ] Tested adding a habit
- [ ] Verified habit appears on dashboard
- [ ] Tested export (⬇ button)
- [ ] Tested logout (🚪 button)
- [ ] Verified redirected back to Auth Screen
- [ ] Logged back in with same email
- [ ] Verified habit still exists (from cloud)

### Step 5: Multi-Device Test (Optional but Recommended)
- [ ] Used second browser or incognito window
- [ ] Signed up with different email
- [ ] Verified only their own data appears
- [ ] Added habit on Device 1
- [ ] Checked it appears in Device 2 immediately (if same account)
- [ ] Verified deletion works
- [ ] Tested in offline mode (DevTools → Network → Offline)
- [ ] Verified app still works with cached data

### Step 6: Data Migration (Optional)
- [ ] Exported old data from localStorage (if had prior data)
- [ ] Noted any important habits/data
- [ ] Chose to either:
  - [ ] Manually re-enter important items, OR
  - [ ] Use import function with old backup

### Step 7: File Cleanup
- [ ] `src/App.jsx` is the canonical main app
- [ ] Updated `src/main.jsx` imports (already points to `src/App.jsx`)

### Step 8: Code Review
- [ ] Reviewed `CLOUD_SETUP_GUIDE.md`
- [ ] Reviewed `CLOUD_CONVERSION_SUMMARY.md`
- [ ] Understood the new architecture
- [ ] Checked all imports in new files exist
- [ ] Verified no TypeScript errors (if enabled)

### Step 9: Environment Configuration
- [ ] Verified `.env` exists
- [ ] Filled in both Supabase variables
- [ ] Verified it's NOT committed to git
- [ ] Added to `.gitignore` (if your repo policy requires it)

### Step 10: Build Test
- [ ] Ran `npm run build`
- [ ] Verified no errors
- [ ] Checked `dist/` folder created
- [ ] Ran `npm run preview`
- [ ] Tested production build locally
- [ ] Tested sign up → login → add habit → logout

---

## Launch Day Checklist

### Pre-Deployment
- [ ] Last-minute testing on latest code
- [ ] Verified all environment variables set
- [ ] Backed up Supabase (optional: export via dashboard)
- [ ] Communicated any downtime to users (if applicable)

### Deployment (Choose your platform)

#### Option A: Vercel
- [ ] Created Vercel account
- [ ] Connected GitHub repo
- [ ] Added environment variables in Vercel Settings > Environment Variables:
  - [ ] VITE_SUPABASE_URL
  - [ ] VITE_SUPABASE_ANON_KEY
- [ ] Triggered deploy
- [ ] Tested deployed URL
- [ ] Verified sign up works
- [ ] Verified data persists

#### Option B: Netlify
- [ ] Created Netlify account
- [ ] Connected GitHub repo
- [ ] Added environment variables in Site Settings > Build & Deploy > Environment
- [ ] Verified build settings: `npm run build`
- [ ] Verified publish directory: `dist`
- [ ] Triggered deploy
- [ ] Tested deployed URL

#### Option C: Other Host
- [ ] Built production bundle: `npm run build`
- [ ] Uploaded `dist/` folder to host
- [ ] Set environment variables on hosting platform
- [ ] Verified domain SSL certificate (HTTPS)
- [ ] Tested all features

### Post-Deployment
- [ ] Monitored for errors (check logs)
- [ ] Tested all tabs load correctly
- [ ] Verified sign up/login works
- [ ] Added test account with real email
- [ ] Tested on mobile device
- [ ] Tested offline mode
- [ ] Collected user feedback
- [ ] Documented any issues

---

## Post-Launch Checklist

### Week 1
- [ ] Monitored Supabase usage (Settings > Usage)
- [ ] Checked error logs daily
- [ ] Responded to user issues
- [ ] Verified database performance
- [ ] Set up monitoring alerts (optional)

### Week 2-4
- [ ] Gathered user feedback
- [ ] Identified improvement opportunities
- [ ] Planned Phase 2 features
- [ ] Documented any bugs found
- [ ] Optimized database queries if needed

### Ongoing
- [ ] Regular backups of Supabase
- [ ] Monitor cloud costs
- [ ] Keep dependencies updated
- [ ] Plan feature improvements
- [ ] Collect user analytics (optional)

---

## Rollback Plan (If Issues)

If deployment fails:

1. **Quick Fix (< 1 hour)**
   - Check environment variables
   - Verify Supabase tables exist
   - Check browser console for errors
   - Try different browser

2. **Rollback to Old Version (1-2 hours)**
   - Revert to old App.jsx (if kept)
   - Keep localStorage-only version
   - Come back to cloud migration later

3. **Investigation (2-8 hours)**
   - Review all logs
   - Check Supabase status
   - Test locally thoroughly
   - Re-deploy carefully

---

## Key Environment Variables

**DO NOT COMMIT THESE TO GIT!**

```bash
# .env (keep private)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

How to get them:
1. Supabase Dashboard
2. Settings (gear icon)
3. API
4. Copy "Project URL" and "anon public" key

---

## Common Issues & Solutions

### "Missing Supabase env vars" Error
**Cause**: `.env` not found or empty
**Fix**: 
1. Create or update `.env` in project root
2. Copy values from Supabase Settings > API
3. Restart dev server

### Authentication fails
**Cause**: Supabase Auth not enabled
**Fix**:
1. Go to Supabase Auth section
2. Click Providers
3. Enable Email
4. Click Save

### Tables don't exist
**Cause**: SQL migration not run
**Fix**:
1. Open Supabase SQL Editor
2. Create new query
3. Paste SUPABASE_SETUP.sql
4. Click Run
5. Wait for completion

### Data shows old stuff after login
**Cause**: Cache not cleared, or new account
**Fix**:
1. Verify logged in with correct account
2. Try different email (new account)
3. Clear browser cache (Ctrl+Shift+Delete)
4. Hard refresh (Ctrl+F5)

### Deployed site not working
**Cause**: Environment variables not set on hosting platform
**Fix**:
1. Go to hosting provider dashboard
2. Find Environment Variables section
3. Add VITE_SUPABASE_URL
4. Add VITE_SUPABASE_ANON_KEY
5. Trigger redeploy

---

## Files to Commit to Git

```
✅ COMMIT THESE:
- src/contexts/AuthContext.jsx
- src/screens/AuthScreen.jsx
- src/services/cloudService.js
- src/App.jsx
- src/main.jsx (updated)
- SUPABASE_SETUP.sql
- CLOUD_SETUP_GUIDE.md
- CLOUD_CONVERSION_SUMMARY.md
- DEPLOYMENT_CHECKLIST.md (this file)

❌ DO NOT COMMIT:
- .env
- node_modules/
- dist/
```

---

## Support Matrix

| Issue | Where to Check | Solution |
|-------|----------------|----------|
| Auth errors | Browser Console (F12) | Check Supabase Auth settings |
| Database errors | Supabase Logs | Check RLS policies |
| Data not syncing | Network tab (F12) | Check internet, Supabase status |
| Performance slow | Supabase Usage | Add indexes, optimize queries |
| Build fails | Terminal output | Check dependencies, env vars |

---

## Success Criteria

✅ **Deployment is successful when:**
1. Users can sign up with email/password
2. Users can log in and see their data
3. Data persists after logout/login
4. Changes sync across devices
5. App works offline with cached data
6. Export/import still available
7. All 6 tabs work normally
8. No console errors
9. Performance is acceptable (<1s load)
10. No data loss

---

**Document Version**: 1.0
**Last Updated**: July 31, 2026
**Status**: Ready for Deployment



