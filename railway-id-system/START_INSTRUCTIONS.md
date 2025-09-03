# 🚂 How to Start the Railway ID Card Management System

## ✅ **Current Status**
- ✅ MongoDB is running
- ✅ Database is seeded with test data
- ✅ All code is implemented and ready

## 🚀 **To Start the Application:**

### **Option 1: Terminal Commands**

Open a terminal and run these commands **one by one**:

```bash
# Navigate to project directory
cd /workspace/railway-id-system

# Start the server
node start-simple.js
```

You should see:
```
🚂 Railway ID Card Management System
=====================================
✅ MongoDB Connected
✅ Routes loaded successfully
🚀 Server running on http://localhost:5000
```

### **Option 2: Using NPM Scripts**

```bash
cd /workspace/railway-id-system
npm run demo
```

---

## 🌐 **Access the Application**

Once the server starts successfully:

1. **Open your web browser**
2. **Go to:** `http://localhost:5000`
3. **You should see the Railway ID System login page**

---

## 🔑 **Login Credentials**

Use these test accounts:

| Role | Username | Password | What You Can Do |
|------|----------|----------|-----------------|
| **Ch.OS** | `chos_admin` | `password123` | Manage licensees, review applications |
| **ACM** | `acm_admin` | `password123` | Approve applications, issue ID cards |
| **Licensee** | `licensee001` | `password123` | Submit staff ID applications |
| **Licensee** | `licensee002` | `password123` | Submit staff ID applications |

---

## 🗄️ **MongoDB Compass Connection**

**Connection String:** `mongodb://localhost:27017`

**Database:** `railway-id-system`

**Collections to explore:**
- `users` - 4 test user accounts
- `stations` - 2 sample railway stations  
- `stalls` - 3 sample vendor stalls
- `applications` - Will populate when you submit applications
- `idcards` - Will populate when ACM approves applications

---

## 🔧 **If Login Still Fails**

### **Check 1: Server Running**
```bash
curl http://localhost:5000/api/health
```
Should return: `{"status":"OK",...}`

### **Check 2: Browser Console**
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Try to login
4. Look for error messages

### **Check 3: Network Tab**
1. In Developer Tools, go to Network tab
2. Try to login
3. Look for failed requests to `/api/auth/login`

---

## 🆘 **Common Issues & Solutions**

### **Issue: "Cannot connect to server"**
**Solution:** The server isn't running
```bash
node start-simple.js
```

### **Issue: "CORS Error"**
**Solution:** Clear browser cache and cookies, restart server

### **Issue: "404 Not Found"**
**Solution:** API routes not loaded properly
```bash
# Restart server
pkill -f node
node start-simple.js
```

### **Issue: MongoDB Connection Error**
**Solution:** MongoDB not running
```bash
mongod --dbpath /tmp/mongodb-data --fork --logpath /tmp/mongodb.log
```

---

## ✅ **Success Indicators**

**Server Started Successfully:**
- Terminal shows "Server running on http://localhost:5000"
- `curl http://localhost:5000/api/health` returns JSON response
- Browser shows Railway ID System login page

**Login Working:**
- Can enter credentials and click Login
- Redirected to role-specific dashboard
- No "failed fetching" errors

**System Fully Operational:**
- Can submit applications as licensee
- Can review applications as Ch.OS
- Can approve applications as ACM
- MongoDB Compass shows data being created

---

## 🎯 **Next Steps After Login**

1. **As Licensee**: Try submitting a staff ID application
2. **As Ch.OS**: Review and forward the application
3. **As ACM**: Approve the application to generate ID card
4. **Monitor in MongoDB Compass**: Watch data being created in real-time

The system is ready to use! 🎉