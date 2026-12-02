# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-12-02 | **Phase:** `Phase 3 — Cross-Platform Deployment (Android APK Built + Web PWA Deployed)`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ให้ใช้งานได้เสถียรทั้ง PC Web (PWA), Android และ iOS
- **งานถัดไป (ทำทันทีเมื่อเปิดแชทใหม่):**
  1. **ทดสอบ Android `.apk` รอบใหม่บนมือถือจริง:** ติดตั้งจากลิงก์ `https://expo.dev/accounts/unclestyle/projects/liftos/builds/ccf7c839-ac38-4346-8902-31a78a52099c` แล้วตรวจการแก้ขอบสีเทาวิดีโอ (`ExerciseMotionPreview.tsx`) และ Full-Pull Routine Sync (`syncEngine.ts`)
  2. **เก็บงาน Git & ปรับแก้ตามผลทดสอบ:** Commit `src/constants/exerciseVideos.ts`, `STATUS.md`, `HANDOFF.md` และแก้งาน UI/UX เพิ่มเติมตาม Feedback หลังทดสอบจริง

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `src/constants/exerciseVideos.ts` — แก้ 9 path โฟลเดอร์ `Traps/` → `traps/` และ `Neck/` → `neck/` (บรรทัด 85–86, 115–121) ให้ตรงตัวพิมพ์เล็ก-ใหญ่บนดิสก์ แก้ปัญหา Metro Bundler หาไฟล์ไม่เจอตอน Build Android
- `STATUS.md` — อัปเดตสถานะ Phase 3 หลัง Build Android `.apk` สำเร็จ

## 3. สถานะการรันและ Build (App & Build Status)
- **Android Bundle Test:** `npx expo export --platform android` ผ่าน (4,665 modules, 936 assets, 0 errors)
- **Android APK ล่าสุด:** `https://expo.dev/accounts/unclestyle/projects/liftos/builds/ccf7c839-ac38-4346-8902-31a78a52099c` (Build ผ่านสมบูรณ์ รวม Full-Pull Sync + Video Edge Fix)
- **Web (PWA / Cloudflare Pages):** อัปโหลด `dist/` ล่าสุดและทดสอบติดตั้ง PWA ใช้งานได้ปกติแล้ว
- **Supabase Cloud:** รัน `0001`, `0002` และ `0003_seed_system_exercises.sql` ครบแล้ว Cloud Sync ทำงานปกติ

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- สร้างไฟล์ `.env` (ไม่อยู่ใน Git) ระบุคีย์: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- ล็อกอิน `npx eas-cli login` (บัญชี `@unclestyle`) ก่อนสั่ง Build `.apk`

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **Case-sensitive paths in Metro:** โฟลเดอร์บนดิสก์สำหรับ `traps/` และ `neck/` เป็นตัวพิมพ์เล็ก ทั้ง `exerciseVideos.ts` และ `exerciseThumbs.ts` ต้องใช้ `traps/`, `neck/` ตัวพิมพ์เล็กให้ตรงกัน
- **Expo CLI บน Windows Sandbox:** คำสั่ง `npx expo ...` / `npx eas-cli ...` ต้องรันนอก sandbox (`BypassSandbox: true`) เพื่อเข้าถึงเครือข่ายและ `~/.expo`, PowerShell 5.1 ใช้ `;` แทน `&&`
- **Android `VideoView` & `TextInput`:** คง `surfaceType="textureView"` ใน `ExerciseMotionPreview.tsx` เพื่อให้ตัดขอบวิดีโอบน Android ได้ และคง `paddingVertical: 0`, `includeFontPadding: false` สำหรับช่องตัวเลขใน `SetRow.tsx`
