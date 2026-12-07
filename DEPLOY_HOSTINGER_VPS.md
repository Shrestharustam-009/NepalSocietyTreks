# Deploying Nepal Society Treks on a Hostinger VPS (Ubuntu + PostgreSQL + PM2 + Nginx)

This guide covers full production deployment on an Ubuntu 22.04 / 24.04 Hostinger VPS.

---

## 1. Server Prerequisites

SSH into your Hostinger VPS and install Node.js 20 LTS, PostgreSQL, Nginx, Certbot, and PM2:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential nginx postgresql postgresql-contrib certbot python3-certbot-nginx

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v

# Install PM2 globally
sudo npm install -g pm2
```

---

## 2. Create PostgreSQL Database & User

```bash
sudo -u postgres psql
```

Inside `psql`, run (replace `STRONG_DB_PASSWORD`):

```sql
CREATE USER nepal_society_user WITH PASSWORD 'STRONG_DB_PASSWORD';
CREATE DATABASE nepal_society_treks OWNER nepal_society_user;
GRANT ALL PRIVILEGES ON DATABASE nepal_society_treks TO nepal_society_user;
\q
```

---

## 3. Clone Repository & Configure Environment

```bash
sudo mkdir -p /var/www/nepalsocietytreks
sudo chown -R $USER:$USER /var/www/nepalsocietytreks
cd /var/www/nepalsocietytreks

git clone https://github.com/Shrestharustam-009/NepalSocietyTreks.git .
cp env.example .env
mkdir -p logs public/uploads
```

Generate two unique 64-character hex secrets for `.env`:

```bash
node -e "console.log('ADMIN_SESSION_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('AUTH_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
```

Edit `.env` (`nano .env`) and set:

- `DATABASE_URL="postgresql://nepal_society_user:STRONG_DB_PASSWORD@127.0.0.1:5432/nepal_society_treks?schema=public"`
- `NEXT_PUBLIC_SITE_URL="https://yourdomain.com"`
- `ADMIN_SESSION_SECRET` & `AUTH_ENCRYPTION_KEY` from above
- Optional SMTP settings (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`) for Trip Enquiry emails, verification, and resets.

---

## 4. Install Dependencies, Sync Database & Build Production App

```bash
npm ci
npx prisma db push
npm run db:seed
npm run build
```

> **Note:** After logging into `/admin/login` with your seeded credentials, immediately change the default admin password and enable Two-Factor Authentication inside `/admin/security`.

---

## 5. Start with PM2 & Configure Auto-Restart

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Run the `sudo env PATH=...` command printed by `pm2 startup` so the app restarts automatically on VPS reboot.

Verify the healthcheck endpoint locally:

```bash
curl -i http://127.0.0.1:3000/api/health
```

Expected response: `200 OK` with `{"ok":true,"status":"healthy","database":"connected",...}`.

---

## 6. Configure Nginx Reverse Proxy & Free SSL

```bash
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/nepalsocietytreks.com
sudo nano /etc/nginx/sites-available/nepalsocietytreks.com
# Replace nepalsocietytreks.com with your actual domain

sudo ln -s /etc/nginx/sites-available/nepalsocietytreks.com /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

# Issue Let's Encrypt HTTPS Certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Make sure Hostinger's VPS firewall (and UFW if active) allows HTTP/HTTPS (`80`, `443`):

```bash
sudo ufw allow 'Nginx Full'
```

---

## 7. Zero-Downtime Redeploy Updates

Whenever you push updates to GitHub:

```bash
cd /var/www/nepalsocietytreks
git pull origin main
npm ci
npx prisma db push
npm run build
pm2 reload nepal-society-treks
```

---

## 8. Backups (PostgreSQL & Uploaded Media)

Uploaded admin media lives under `public/uploads/` (git-ignored so `git pull` never touches it). Back up both PostgreSQL and `public/uploads/`:

```bash
pg_dump -U nepal_society_user -h 127.0.0.1 nepal_society_treks | gzip > ~/backup-db-$(date +%F).sql.gz
tar -czf ~/backup-uploads-$(date +%F).tar.gz /var/www/nepalsocietytreks/public/uploads
```
