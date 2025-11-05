# Setup Instructions for Physical Device

## Important: API URL Configuration

When running on a **physical Android device**, `localhost` won't work because it refers to the device itself, not your development machine.

### Steps to Fix:

1. **Find your computer's IP address:**
   - Windows: Open Command Prompt and run `ipconfig`
   - Mac/Linux: Run `ifconfig` or `ip addr`
   - Look for IPv4 Address (usually something like `192.168.x.x`)

2. **Update the API URL:**
   - Open `twocentsfrontend/src/config/api.ts`
   - Replace `localhost` with your IP address:
   
   ```typescript
   export const API_BASE_URL = __DEV__ 
     ? 'http://192.168.1.XXX:3000'  // Replace XXX with your IP
     : 'https://your-production-api.com';
   ```

3. **Make sure backend is running:**
   ```bash
   cd backend
   npm start
   ```
   You should see: `Server running on port 3000`

4. **Make sure your phone and computer are on the same WiFi network**

5. **Restart the Expo app** after changing the API URL

### For Android Emulator:
- Use `http://10.0.2.2:3000` instead of `localhost:3000`

### For iOS Simulator:
- `localhost` should work fine

## Quick Test

1. Open browser on your computer
2. Visit: `http://localhost:3000/health` (or `http://YOUR_IP:3000/health`)
3. Should return: `{"status":"ok","timestamp":"..."}`

If this works, your backend is running correctly!

