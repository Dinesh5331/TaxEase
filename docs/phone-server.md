# Run the backend on an Android phone (iQOO Z6 Pro)

Keeps Android and runs the API inside a Debian environment in Termux, with ngrok as the public address. No Docker, no
unlocking, nothing is wiped. **Not tested on a phone**: expect to fix small things along the way.

You need about 2 GB of free RAM. Check first: restart the phone, open nothing, then Settings → Memory (or `free -m` in Termux).

## 1. On your PC

The phone downloads the code from GitHub, so the latest changes must be pushed to the branch first. The PDFs and the search
index are not in Git, so you copy them across once.

From `D:\TaxAssist\backend` in PowerShell:

```powershell
tar -a -c -f $HOME\Desktop\corpus.zip docs/laws docs/Guidelines docs/eligibility vectorstore
```

Copy `corpus.zip` (about 340 MB) to the phone's **Download** folder over USB.

## 2. Phone settings

- Settings → Battery → set **Termux** to *Unrestricted* / no battery optimisation, and lock it in the recent-apps list.
- Charge limit: look for an 80% limit in the battery settings. Check the battery for swelling every week.
- **Android 12 kills background processes.** Check your version with Settings → About phone. On Android 12, run this from
  your PC with USB debugging on:

  ```powershell
  adb shell "/system/bin/device_config set_sync_disabled_for_tests persistent; /system/bin/device_config put activity_manager max_phantom_processes 2147483647"
  ```

  On Android 12L or newer, run `adb shell "settings put global settings_enable_monitor_phantom_procs false"` instead.
  Without this you will see `Process completed (signal 9)`.

## 3. Install Termux and Debian

1. Install **F-Droid**, then install **Termux** from F-Droid. The Play Store version is outdated.
2. In Termux:

   ```bash
   pkg update && pkg install proot-distro
   termux-setup-storage          # allow access when asked
   proot-distro install debian
   ```

3. Enter Debian with the Download folder available inside it:

   ```bash
   proot-distro login debian --bind /storage/emulated/0/Download:/mnt/dl
   ```

## 4. One-time setup (inside Debian)

```bash
apt-get update && apt-get install -y git curl
git clone --depth 1 -b feat/rag-hardening-and-docs https://github.com/Dinesh5331/TaxEase.git ~/TaxEase
bash ~/TaxEase/backend/scripts/phone_setup.sh
```

The script installs everything, unpacks `corpus.zip`, then asks for two secrets **which you type yourself**: your Groq key
and your ngrok authtoken. It creates the `.env` with a random `SECRET_KEY` and a local SQLite database, so you do not need
Neon. Installing the Python packages takes a while.

If it stops at the PyTorch step, no CPU-only PyTorch was found for the phone. Don't work around it by installing the
default build, which is a multi-gigabyte GPU version.

## 5. Start the server

Leave Debian (`exit`), then in Termux:

```bash
termux-wake-lock
proot-distro login debian --bind /storage/emulated/0/Download:/mnt/dl -- bash ~/TaxEase/backend/scripts/phone_start.sh
```

It waits for the API, then prints the public address (`https://….ngrok-free.dev` or similar) and the memory in use.
The first start loads the models and can take a few minutes. Don't swipe Termux away, and keep its notification.

Useful commands inside Debian: `tmux ls`, `tmux attach -t api` (detach with Ctrl+b then d),
`bash ~/TaxEase/backend/scripts/phone_start.sh stop`.

## 6. Point the website at it

In Vercel (the `tax-ease-ep2t` project) set `NEXT_PUBLIC_API_URL` to the public address, for Production and Preview, and
redeploy. ngrok's free plan keeps the same address between restarts, but you can't choose its name.

The live site also needs the new frontend, which sends the login token. Merge the branch into `main` first.

## 7. Check it works

- Open `<public address>/api/health`: you should see `{"status":"ok"}`.
- On the site, create an account, ask a question, and try ITR Form Check.
- In Debian, `free -m` shows memory. If available memory drops under about 500 MB, close apps or use the PC instead.

## Limits and risks

- **After a reboot or power cut** you start it again by hand (step 5).
- **Groq's daily allowance** (about 90 answers) still applies; the processing runs on the phone.
- **Slower than your PC.** The phone's processor is weaker, so answers will take longer. Not measured.
- **Public means public.** Anyone with the address can reach the sign-up page. Questions and Form 16 text are sent to Groq.
- **Heat and battery.** Keep it cool and don't leave a swollen battery plugged in.
