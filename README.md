# DoctorTrack — Doctor & Patient Scheduling System

**DoctorTrack** is a modern clinical scheduling suite available in two synchronized editions:

1. **Java Desktop Edition** — Built with **Java 21+, Maven, Swing, FlatLaf 3.8, LGoodDatePicker, and MySQL**.
2. **GitHub Pages Web Edition** — Pure HTML5/CSS3/ES6 static web app in [`docs/`](docs/) with browser `localStorage` persistence and MySQL `.sql` export.

Live Web Edition URL (after enabling GitHub Pages):
**`https://ivanclarion.github.io/DOCTRAC/`**

---

## Key Features (Desktop & Web Editions)

- **Modern Minimalist Animated Loading Screen**: 60 FPS animated pulse ring, rotating orbital arc spinner, medical emblem with live ECG heartbeat wave, eased progress bar, and fade-out transition.
- **60 FPS Shimmer Skeleton Loader**: Layout-matched skeleton placeholders before components render on launch, sidebar tab switches, and data refreshes.
- **Dashboard Overview**: 4 real-time KPI metric cards (*Active Doctors*, *Registered Patients*, *Today's Schedule*, *Completed Today*), *Today's Appointment Queue* with one-click status updates, and *Doctor Live Availability* status cycling.
- **Patient Registry**: Full CRUD for patient profiles, age, gender, blood type filtering, contact details, and medical notes/allergies.
- **Appointment & Scheduling Engine**: 30-minute time slot booking with automatic **Double-Booking** & **On-Leave Doctor** conflict protection, multi-criteria date/status filtering, and instant search.
- **Doctor Tracker**: Full CRUD for doctor profiles, specializations, clinic rooms, shift hours, consultation fees (`₱`), and live availability status.
- **Web Edition Extras**: Automatic browser `localStorage` persistence, **Export SQL** (generates a MySQL script compatible with `doctor_track_db`), and **Reset Data** button.

---

## Running the Java Desktop Edition

1. Execute [`mysqlschema.sql`](mysqlschema.sql) in MySQL Workbench to create `doctor_track_db` and its tables.
2. Verify your MySQL credentials in `src/main/java/com/doctortrack/DBConnection.java` (defaults: `localhost:3306`, user `root`, password `admin123`).
3. Launch via Maven Wrapper:
   ```powershell
   .\mvnw.cmd exec:java
   ```

---

## Deploying the GitHub Pages Web Edition

1. Push this repository to GitHub (`main` branch).
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment → Source**, choose either:
   - **GitHub Actions** *(recommended — automatically deploys via `.github/workflows/pages.yml`)*, **or**
   - **Deploy from a branch** → Branch `main` → Folder `/docs` → **Save**.
4. Visit `https://ivanclarion.github.io/DOCTRAC/` once deployment completes.
