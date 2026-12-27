# Absensi WFH + Monitoring Karyawan
Butuh Node.js 18+ dan XAMPP.
1. XAMPP: start MySQL (Apache untuk phpMyAdmin), lalu import database.sql.
2. Terminal 1: cd backend && npm install && npm run employee   (port 3001)
3. Terminal 2: cd backend && npm run attendance                (port 3002)
4. Terminal 3: cd web && npm install && npm run dev
5. Karyawan: http://localhost:5173/absensi.html
   HRD:      http://localhost:5173/hrd.html  (admin@kantor.com / admin123)

Dua service (employee & attendance) berbagi satu database.
