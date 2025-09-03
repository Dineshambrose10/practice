# 🚀 Quick Start Guide - Railway ID System

## 📋 **Step-by-Step Startup Instructions**

### **Step 1: Verify MongoDB is Running**
MongoDB is already running! ✅ 
```bash
# You can verify with:
ps aux | grep mongod
```

### **Step 2: Connect MongoDB Compass**
1. Open **MongoDB Compass**
2. Connect to: `mongodb://localhost:27017`
3. You should see the database: `railway-id-system`

### **Step 3: Ensure Database is Seeded**
```bash
npm run seed
```

### **Step 4: Start the Server (Choose One Method)**

#### **Method A: Simple Demo Server**
```bash
node start-simple.js
```

#### **Method B: Regular Start**
```bash
npm start
```

#### **Method C: Development Mode**
```bash
npm run dev
```

### **Step 5: Test the Connection**
```bash
# Test if server is responding
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2024-01-XX...",
  "message": "Railway ID System is running"
}
```

---

## 🔧 **Troubleshooting Login Issues**

### **Problem: "Failed Fetching" Error**

This usually means the server isn't running or there's a connection issue.

#### **Solution 1: Check Server Status**
```bash
# Check if any Node.js process is running on port 5000
netstat -tlnp | grep :5000
# OR
lsof -i :5000
```

#### **Solution 2: Manual Server Start**
```bash
# Kill any existing Node processes
pkill -f node

# Start fresh
node start-simple.js
```

#### **Solution 3: Check Browser Console**
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Try to login
4. Look for error messages

Common errors and solutions:
- **CORS Error**: Server CORS is misconfigured
- **Network Error**: Server not running
- **404 Error**: API routes not loaded

---

## 🎯 **Complete Startup Sequence**

Run these commands one by one:

```bash
# 1. Navigate to project
cd /workspace/railway-id-system

# 2. Verify MongoDB (should show process)
ps aux | grep mongod

# 3. Seed database
npm run seed

# 4. Start server
node start-simple.js
```

You should see output like:
```
🚂 Railway ID Card Management System
=====================================
✅ MongoDB Connected
✅ Routes loaded successfully
🚀 Server running on http://localhost:5000
```

---

## 🌐 **Access the Application**

1. **Open browser**: http://localhost:5000
2. **Login with test credentials**:
   - Ch.OS: `chos_admin` / `password123`
   - ACM: `acm_admin` / `password123`
   - Licensee: `licensee001` / `password123`

---

## 🔍 **MongoDB Compass Usage**

### **Connection String**
```
mongodb://localhost:27017
```

### **Database Name**
```
railway-id-system
```

### **Collections to Explore**
- `users` - User accounts (4 test users)
- `stations` - Railway stations (2 sample stations)
- `stalls` - Vendor stalls (3 sample stalls)
- `applications` - ID card applications (empty initially)
- `idcards` - Issued ID cards (empty initially)

### **Sample Queries in Compass**
```javascript
// Find all licensees
{ "role": "licensee" }

// Find active stalls
{ "isActive": true }

// Find applications by status
{ "status": "Approved" }
```

---

## ⚡ **Quick Test**

After starting the server:

1. **Test API directly**:
   ```bash
   curl http://localhost:5000/api/health
   ```

2. **Test login**:
   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"chos_admin","password":"password123"}'
   ```

3. **Open web interface**: http://localhost:5000

---

## 🆘 **If Still Having Issues**

### **Check Logs**
```bash
# Check MongoDB logs
tail -f /tmp/mongodb.log

# Check for port conflicts
netstat -tlnp | grep :5000
```

### **Reset Everything**
```bash
# Kill all processes
pkill -f mongod
pkill -f node

# Restart MongoDB
mongod --dbpath /tmp/mongodb-data --fork --logpath /tmp/mongodb.log

# Reseed database
npm run seed

# Start server
node start-simple.js
```

### **Alternative Port**
If port 5000 is busy, edit `.env`:
```
PORT=3001
```

Then access at: http://localhost:3001

---

## 📞 **Need Help?**

If you're still having issues:

1. **Share the exact error message** you see in browser console
2. **Check if MongoDB Compass connects** to `mongodb://localhost:27017`
3. **Verify the server output** when running `node start-simple.js`

The system is fully implemented and should work once the server starts properly!