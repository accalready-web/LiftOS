# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-11-30 | **Phase:** `Phase 3 — Cross-Platform Deployment (Android APK Built + Cloudflare Pages Web Deployed)`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ให้ใช้งานได้จริงทั้ง PC, Android และ iOS
- **งานถัดไป (ทำทันทีเมื่อเปิดแชทใหม่):**
  1. **สแกนและผูกวิดีโอใหม่ใน `assets/motions/`:** มีไฟล์ `.mp4` เพิ่มใน `assets/motions/` (`abdominals`, `chest`, `Lats`, `Neck`, `Traps`, `biceps`, `forearms`, `lower back`, `shoulders`, `triceps`) ให้จับคู่/เพิ่มท่าและคำแนะนำภาษาไทยลง `src/constants/seedExercises.json` และ `src/constants/exerciseVideos.ts`
  2. **(ถ้าผู้ใช้ต้องการ Cloud Sync ข้ามเครื่อง)** ตั้งค่าโปรเจกต์ Supabase + รัน `supabase/migrations/0001_initial_schema.sql` & `0002_set_rest_seconds.sql` + ใส่ `.env` แล้ว Build/Export ใหม่
  3. **(ถ้าต้องการอัปเดตเวอร์ชันหน้า)** แก้ TS2345 `'/(tabs)/'` → `'/'` ใน `login.tsx`, `(tabs)/_layout.tsx`, `_layout.tsx` และอัปเดตแพ็กเกจ `expo` ตาม `expo-doctor`

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `package.json`, `package-lock.json` — ติดตั้ง `expo-video` สำหรับเล่น `.mp4` บน Android/iOS Native
- `app.json`, `app/+html.tsx` — เพิ่ม `ios.bundleIdentifier` (`com.liftos.app`), Web PWA meta tags (`apple-mobile-web-app-capable`), และผูก EAS project (`@unclestyle/liftos`)
- `src/components/exercise/ExerciseMotionPreview.tsx` & `ExerciseDetailView.tsx` — เพิ่ม `NativeMotionVideo` (`expo-video`), ปรับเป็น Full-bleed ด้านบนสุด (ไม่มี Card/วงกลมข้างหน้า), ใช้ `contain` + `scale(1.03)` ตัดขอบเส้นวิดีโอ, และปุ่ม Play/Pause มุมขวาบน
- `src/components/exercise/MuscleGroupIcon.tsx` & `ExercisePicker.tsx` — เปลี่ยนรูปกลุ่มกล้ามเนื้อเป็น `expo-image` และปรับแถบปุ่มกรองเป็น `flexWrap: 'wrap'` ไม่ทะลุขอบขวาบนมือถือ
- `src/components/common/RestDurationInputs.tsx`, `src/components/workout/SetRow.tsx`, `app/routine/[id].tsx` — เพิ่ม `multiline={false}`, `scrollEnabled={false}`, `paddingVertical: 0`, `includeFontPadding: false` และปรับความสูงช่องเวลาพักเป็น `42px` (`38px` compact) แก้ตัวเลขโดนตัด/เลื่อนขึ้นลงบน Android
- `src/lib/notifications.ts` & `src/stores/useActiveWorkoutStore.ts` — ครอบ `try/catch` รอบฟังก์ชันแจ้งเตือน Rest Timer กัน error toast บน Expo Go
- `STATUS.md` — อัปเดตความคืบหน้าล่าสุดแล้ว

## 3. สถานะการรันและ Build (App & Build Status)
- **Android APK (`.apk`):** Build `preview` สำเร็จแล้วบน EAS Cloud (`https://expo.dev/accounts/unclestyle/projects/liftos/builds/953f0aaf-a3af-4217-bddf-95a941b6ad50`)
- **PC & iOS Web App (PWA):** Export ด้วย `npx expo export --platform web` ได้โฟลเดอร์ `dist/` และอัปโหลดขึ้น Cloudflare Pages เรียบร้อย (ใช้งานแบบ Local-Only Offline ได้ทันที)
- **Static Check:** ไฟล์ที่แก้ไขทั้งหมดผ่าน `npx tsc --noEmit` 0 errors (คงเหลือ TS2345 เดิม 5 จุดเรื่อง `'/(tabs)/'` ใน `login.tsx`, `(tabs)/_layout.tsx`, `_layout.tsx`)

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- ล็อกอิน `npx eas-cli login` (บัญชี `@unclestyle`) หากต้องการสั่ง Build `.apk` รอบใหม่
- สร้างไฟล์ `.env` (เฉพาะเมื่อต้องการเปิด Supabase Cloud Sync) โดยระบุคีย์:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **Android `TextInput` โดนตัด/เลื่อนขึ้นลง:** ต้องใส่ `multiline={false}`, `scrollEnabled={false}`, `paddingVertical: 0`, `includeFontPadding: false` และความสูง ≥ `38–42px`
- **Expo Go Notifications:** บน Expo Go Android การ schedule notification อาจ throw error จึงต้องครอบ `try/catch` เสมอ
- **Expo CLI บน Windows Sandbox:** คำสั่ง `npx expo ...` ต้องการเขียน `~/.expo` (ถ้าติด `EPERM` ให้รันนอก sandbox) และ PowerShell 5.1 ไม่รองรับ `&&` ให้ใช้ `;` แทน
- **หมายเหตุความปลอดภัย:** ไฟล์ `.apk` และ `dist/` ปัจจุบันยังไม่ได้ใส่ `.env` ของ Supabase (ทำงานในโหมด Local-Only Offline)
