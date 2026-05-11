# Deploying SiteSafe to Fly.io

Two Fly apps:
- **`sitesafe-api`** — Django backend (port 8000)
- **`sitesafe`** — Next.js frontend (port 3000)

Both run in `jnb` (Johannesburg). SQLite lives on a persistent volume.

---

## Prerequisites

```powershell
# Install Fly CLI (Windows PowerShell)
iwr https://fly.io/install.ps1 -useb | iex

# Authenticate
fly auth login
```

---

## 1. Push to GitHub (one-time)

```powershell
cd C:\NEW_file_management\sitesafe
git init
git add .
git commit -m "Initial SiteSafe commit"
git branch -M main
git remote add origin https://github.com/MzwakheRadebe/sitesafe.git
git push -u origin main
```

---

## 2. Deploy the backend

```powershell
cd C:\NEW_file_management\sitesafe\backend

# Create the app (use the name in fly.toml: sitesafe-api)
fly apps create sitesafe-api --org personal

# Create the persistent volume (1GB for SQLite + uploaded files)
fly volumes create sitesafe_data --region jnb --size 1 --app sitesafe-api

# Set the production secret key
fly secrets set DJANGO_SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(50))')" --app sitesafe-api
fly secrets set FIELD_ENCRYPTION_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(24))')" --app sitesafe-api

# Deploy
fly deploy --app sitesafe-api
```

After deploy:
```powershell
# Run the demo seed inside the running container
fly ssh console --app sitesafe-api -C "python manage.py seed_doc_types"
fly ssh console --app sitesafe-api -C "python manage.py seed_demo"
```

Backend URL → **https://sitesafe-api.fly.dev**
Test it: https://sitesafe-api.fly.dev/healthz/

---

## 3. Deploy the frontend

```powershell
cd C:\NEW_file_management\sitesafe\frontend

fly apps create sitesafe --org personal
fly deploy --app sitesafe
```

Frontend URL → **https://sitesafe.fly.dev**

---

## 4. Connect the two (CORS)

```powershell
fly secrets set CORS_ALLOWED_ORIGINS="https://sitesafe.fly.dev" --app sitesafe-api
```

---

## Common commands

| Action | Command |
|---|---|
| Tail logs | `fly logs --app sitesafe-api` |
| SSH in | `fly ssh console --app sitesafe-api` |
| Redeploy after code change | `fly deploy --app sitesafe-api` |
| Check status | `fly status --app sitesafe-api` |
| List secrets | `fly secrets list --app sitesafe-api` |

---

## Cost
**$0/month** on free tier:
- 3 shared-cpu-1x VMs (we use 2: api + web)
- 3GB persistent volume (we use 1GB)
- Both apps `auto_stop_machines = "stop"` → idle = no cost
