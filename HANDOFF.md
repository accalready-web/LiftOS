# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-12-01 | **Phase:** `Phase 3 — Cross-Platform Deployment (Sync, Multiline Notes & Video Edge Fixes)`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ให้ใช้งานได้เสถียรทั้ง PC Web (PWA), Android และ iOS
- **งานถัดไป (ทำทันทีเมื่อเปิดแชทใหม่):**
  1. **Build Android `.apk` รอบใหม่:** รัน `npx eas-cli build --platform android --profile preview --non-interactive` (`BypassSandbox: true`) เพื่อให้มือถือได้รับการแก้ขอบสีเทาวิดีโอ (`ExerciseMotionPreview.tsx`) และการ Sync Routine ครบ 100% (`syncEngine.ts` `FULL_PULL_TABLES`)

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `public/manifest.json`, `public/sw.js`, `public/index.html`, `public/icons/*.png`, `app/+html.tsx` — ตั้งค่า Web App ให้เป็น PWA เต็มรูปแบบ (Installable บน Chrome/Edge/Android/iOS + Service Worker) และ Re-export `dist/` แล้ว

- `supabase/migrations/0003_seed_system_exercises.sql` — สร้างไฟล์ SQL Seed ท่าพื้นฐานครบ 445 ท่าลง Supabase (`public.exercises`) แก้ Error `routine_exercises_exercise_id_fkey` (รันบน Supabase SQL Editor เรียบร้อยแล้ว)
- `src/services/syncEngine.ts` — เพิ่ม `FULL_PULL_TABLES` (`routine_folders`, `routines`, `routine_exercises`, `routine_sets`, `user_settings`) ให้ดึงครบทุกแถวเสมอ แก้ปัญหา Routine ตกหล่นข้ามเครื่องจาก Delta Timestamp
- `app/_layout.tsx` — รอ `isInitialized` โหลด Session เสร็จก่อนเรนเดอร์ `<Stack>` แก้ปัญหาเปิดแอป/รีเฟรชแล้ว Routine หายชั่วคราว
- `app/(tabs)/index.tsx`, `app/(tabs)/history.tsx`, `app/(tabs)/exercises.tsx` — รีเฟรชรายการอัตโนมัติเมื่อ `authUserId` / `lastSyncedAt` เปลี่ยน และเพิ่ม `void syncNow()` หลังแก้/ลบ/เลื่อนลำดับ Routine & Folder
- `app/routine/[id].tsx` — เพิ่ม `navigateBack()` (`canGoBack() ? back() : replace('/')`), `void syncNow()` หลัง Save และขยายความสูงช่อง Note อัตโนมัติบน Web
- `src/components/workout/ExerciseCard.tsx` — เปิด `multiline`, `scrollEnabled={false}`, `textAlignVertical="top"` และ Auto-height ให้ช่อง Note หน้าเริ่มเล่น
- `src/components/exercise/ExerciseMotionPreview.tsx` — เพิ่ม `surfaceType="textureView"` บน Android, ปรับ `scale(1.06)` และแถบ `topWhiteMask` (`#FFFFFF`, `10px`) ปิดเงาขอบบนวิดีโอ
- `src/constants/exerciseVideos.ts` — แก้ 9 path โฟลเดอร์ `traps/` → `Traps/`, `neck/` → `Neck/` ให้ตรงตัวพิมพ์ใหญ่-เล็กบนดิสก์

## 3. สถานะการรันและ Build (App & Build Status)
- **Static Check:** `npx tsc --noEmit` ผ่าน **0 errors**
- **Supabase Cloud:** รัน `0001`, `0002` และ `0003_seed_system_exercises.sql` ครบแล้ว Cloud Sync ทำงานปกติ
- **Android APK ล่าสุด:** `https://expo.dev/accounts/unclestyle/projects/liftos/builds/874fd0e2-e6a2-401d-bb37-e6753a460096` (ยังไม่มี 2 ไฟล์ล่าสุด: `ExerciseMotionPreview.tsx` และ `syncEngine.ts`)
- **Web (PWA / Cloudflare Pages):** อัปโหลด `dist/` ล่าสุดและทดสอบติดตั้ง PWA ใช้งานได้ปกติแล้ว (รวม Full-Pull Sync + Video Edge Fix)

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- สร้างไฟล์ `.env` (ไม่อยู่ใน Git) ระบุคีย์: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- ล็อกอิน `npx eas-cli login` (บัญชี `@unclestyle`) ก่อนสั่ง Build `.apk`

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **Case-sensitive paths in Metro:** ชื่อโฟลเดอร์ใน `exerciseVideos.ts` (`Traps/`, `Neck/`) และ `exerciseThumbs.ts` (`traps/`, `neck/`) ต้องตรงตัวพิมพ์ใหญ่-เล็กกับดิสก์ 100%
- **Expo CLI บน Windows Sandbox:** คำสั่ง `npx expo ...` / `npx eas-cli ...` ต้องรันนอก sandbox (`BypassSandbox: true`) เพื่อเข้าถึงเครือข่ายและ `~/.expo`, PowerShell 5.1 ใช้ `;` แทน `&&`
- **Android `VideoView` & `TextInput`:** คง `surfaceType="textureView"` ใน `ExerciseMotionPreview.tsx` เพื่อให้ตัดขอบวิดีโอบน Android ได้ และคง `paddingVertical: 0`, `includeFontPadding: false` สำหรับช่องตัวเลขใน `SetRow.tsx`
