# Deployment Guide - Railway ID Card Management System

## Production Deployment Checklist

### 1. Environment Setup

#### Server Requirements
- Node.js 16+ 
- MongoDB 4.4+
- SSL Certificate
- Minimum 2GB RAM, 50GB Storage
- Ubuntu 20.04+ or CentOS 8+ recommended

#### Environment Variables (.env)
```bash
# Production settings
NODE_ENV=production
PORT=5000

# Database
MONGODB_URI=mongodb://username:password@your-mongo-host:27017/railway-id-system

# Security
JWT_SECRET=your-super-secure-256-bit-secret-key
JWT_EXPIRE=7d
BCRYPT_ROUNDS=12

# File uploads
MAX_FILE_SIZE=1048576
UPLOAD_PATH=/var/www/railway-id-system/uploads

# QR Code verification URL
QR_BASE_URL=https://your-domain.com/verify

# Email notifications
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=noreply@your-domain.com
SMTP_PASS=your-app-password

# Rate limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
```

### 2. Database Setup

#### MongoDB Configuration
```bash
# Install MongoDB
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB service
sudo systemctl start mongod
sudo systemctl enable mongod

# Create database user
mongo
> use railway-id-system
> db.createUser({
    user: "railway_admin",
    pwd: "secure_password",
    roles: ["readWrite"]
  })
```

#### Initialize Database
```bash
npm run seed
```

### 3. Application Deployment

#### Using PM2 (Recommended)
```bash
# Install PM2 globally
npm install -g pm2

# Start application
pm2 start backend/server.js --name "railway-id-system"

# Save PM2 configuration
pm2 save
pm2 startup
```

#### PM2 Ecosystem File (ecosystem.config.js)
```javascript
module.exports = {
  apps: [{
    name: 'railway-id-system',
    script: 'backend/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

### 4. Reverse Proxy Setup (Nginx)

#### Nginx Configuration
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # File upload size
    client_max_body_size 10M;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Serve uploaded files securely
    location /uploads/ {
        alias /var/www/railway-id-system/backend/uploads/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 5. File Storage Configuration

#### Local Storage (Development)
```bash
# Create upload directories
mkdir -p /var/www/railway-id-system/backend/uploads/{documents,id-cards,qr-codes}
chown -R www-data:www-data /var/www/railway-id-system/backend/uploads
chmod -R 755 /var/www/railway-id-system/backend/uploads
```

#### AWS S3 (Production Recommended)
```javascript
// backend/config/storage.js
const AWS = require('aws-sdk');

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

module.exports = s3;
```

### 6. Backup Strategy

#### Database Backup Script
```bash
#!/bin/bash
# backup-db.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mongodb"
DB_NAME="railway-id-system"

mkdir -p $BACKUP_DIR

mongodump --db $DB_NAME --out $BACKUP_DIR/backup_$DATE

# Keep only last 7 days of backups
find $BACKUP_DIR -type d -name "backup_*" -mtime +7 -exec rm -rf {} \;

echo "Database backup completed: backup_$DATE"
```

#### File Backup Script
```bash
#!/bin/bash
# backup-files.sh

DATE=$(date +%Y%m%d_%H%M%S)
UPLOAD_DIR="/var/www/railway-id-system/backend/uploads"
BACKUP_DIR="/backups/uploads"

mkdir -p $BACKUP_DIR

tar -czf $BACKUP_DIR/uploads_backup_$DATE.tar.gz -C $UPLOAD_DIR .

# Keep only last 7 days of backups
find $BACKUP_DIR -name "uploads_backup_*.tar.gz" -mtime +7 -delete

echo "Files backup completed: uploads_backup_$DATE.tar.gz"
```

#### Crontab Setup
```bash
# Add to crontab (crontab -e)
0 2 * * * /path/to/backup-db.sh
0 3 * * * /path/to/backup-files.sh
```

### 7. Monitoring & Logging

#### Log Rotation
```bash
# /etc/logrotate.d/railway-id-system
/var/www/railway-id-system/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reload railway-id-system
    endscript
}
```

#### Health Monitoring
```bash
# Add to crontab for health checks
*/5 * * * * curl -f http://localhost:5000/api/health || echo "Server down" | mail -s "Railway ID System Alert" admin@your-domain.com
```

### 8. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal (already set up by certbot)
sudo certbot renew --dry-run
```

### 9. Firewall Configuration

```bash
# UFW configuration
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable

# Block direct access to application port
sudo ufw deny 5000
```

### 10. Performance Optimization

#### Node.js Optimization
```javascript
// Add to server.js for production
if (process.env.NODE_ENV === 'production') {
  // Compression
  const compression = require('compression');
  app.use(compression());
  
  // Trust proxy
  app.set('trust proxy', 1);
}
```

#### MongoDB Optimization
```javascript
// Add indexes for better performance
db.applications.createIndex({ "licensee": 1, "status": 1 })
db.applications.createIndex({ "submittedAt": -1 })
db.applications.createIndex({ "aadhaarNumber": 1 })
db.idcards.createIndex({ "application": 1 })
db.idcards.createIndex({ "cardNumber": 1 })
```

### 11. Security Hardening

#### Server Security
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install fail2ban
sudo apt install fail2ban

# Configure firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
```

#### Application Security
- Change default JWT secret
- Use strong passwords for database users
- Enable MongoDB authentication
- Regular security updates
- Input validation on all endpoints
- File upload restrictions
- Rate limiting on sensitive endpoints

### 12. Scaling Considerations

#### Horizontal Scaling
- Use PM2 cluster mode
- Load balancer (Nginx/HAProxy)
- Database replica sets
- CDN for static assets

#### Vertical Scaling
- Monitor resource usage
- Optimize database queries
- Implement caching (Redis)
- Database connection pooling

### 13. Maintenance

#### Regular Tasks
- Monitor disk space
- Check log files
- Update dependencies
- Security patches
- Database optimization
- Backup verification

#### Health Checks
- Application uptime
- Database connectivity
- File system permissions
- SSL certificate expiry

## Support

For deployment issues or production support:
- Check logs: `pm2 logs railway-id-system`
- Monitor status: `pm2 status`
- Restart application: `pm2 restart railway-id-system`