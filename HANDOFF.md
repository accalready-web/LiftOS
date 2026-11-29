# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-11-29 | **Phase:** `Phase 2 + UX Polish Complete → Video Mapping / Phase 3 Ready`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ตามแผน `docs/03_TASKS.md`
- **งานถัดไป (ทำทันทีเมื่อเปิดแชทใหม่):**
  1. **สแกนและผูกวิดีโอใหม่ใน `assets/motions/`:** ผู้ใช้วางไฟล์ `.mp4` เพิ่มเติมไว้ใน `assets/motions/abdominals/`, `assets/motions/chest/`, `assets/motions/Lats/`, `assets/motions/Neck/`, `assets/motions/Traps/` แล้ว ให้สแกนจับคู่/เพิ่มท่าพร้อมคำแนะนำภาษาไทยลง `src/constants/seedExercises.json` และ `src/constants/exerciseVideos.ts`
  2. **(ถ้าผู้ใช้ต้องการ)** แก้ TS2345 `'/(tabs)/'` → `'/'` ใน `app/(auth)/login.tsx`, `app/(tabs)/_layout.tsx`, `app/_layout.tsx` และเริ่ม Phase 3 (`docs/03_TASKS.md` Step 3.1–3.3)

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `src/components/common/RestDurationInputs.tsx` — คอมโพเนนต์กรอกเวลาพักแบบ 2 ช่อง (`นาที` : `วินาที`) และตัวจัดรูปแบบ `formatRestClock`
- `src/components/exercise/MuscleGroupIcon.tsx` & `assets/muscles/*.jpg` — ภาพกายวิภาค 3D แบบวงกลมไฮไลต์มัดกล้ามเนื้อสีส้ม (`#F97316`) 12 ส่วน
- `src/components/exercise/ExercisePicker.tsx` — การ์ดเลือกมัดกล้ามเนื้อ 2 คอลัมน์ (Upper Body / Lower Body / Other), จัดหมวด `SectionList`, แก้แถบปุ่มกรอง, และปรับปุ่ม `All Muscle Groups` เป็นปุ่ม Pill
- `src/components/exercise/ExerciseDetailView.tsx` — ตัดปุ่ม `Default` ใน Weight Unit Override ออก (เหลือ `kg` / `lbs` ตาม Settings) และเชื่อม `ExerciseMotionPreview`
- `src/components/exercise/ExerciseMotionPreview.tsx` & `src/constants/exerciseVideos.ts` — แสดงภาพ 3D กล้ามเนื้อเป้าหมายคู่กับวิดีโอ `.mp4` วนลูป (หรือภาพสาธิต 2 จังหวะจาก `free-exercise-db`)
- `src/constants/seedExercises.json` & `src/services/seedService.ts` — แปลคำแนะนำ 89 ท่าเป็นภาษาไทย + ลิงก์ภาพ `free-exercise-db` และอัปเดตลง Local DB อัตโนมัติ
- `app/(tabs)/index.tsx` — ตัดปุ่ม `Start Empty Workout` ออก
- `app/routine/[id].tsx`, `src/components/workout/{SetRow,ExerciseCard}.tsx`, `src/stores/useActiveWorkoutStore.ts`, `src/services/{routineService,workoutService}.ts`, `src/lib/storage/{migrations,sqlite.native}.ts`, `supabase/migrations/0002_set_rest_seconds.sql` — เพิ่มเวลาพักแยกเฉพาะเซ็ต `W`, แสดงเวลาพักทุกเซ็ตใน Start Routine, และใช้ช่อง `นาที : วินาที`
- `STATUS.md` — อัปเดตความคืบหน้าล่าสุดแล้ว

## 3. สถานะการรันและ Build (App & Build Status)
- **Expo Web:** รันทดสอบได้ด้วย `npx expo start --web` (`http://localhost:8081`)
- **Static Check:** `npx tsc --noEmit` ผ่าน 0 errors ในไฟล์ที่แก้ไขทั้งหมด (คงเหลือ TS2345 เดิม 5 จุดเรื่อง `'/(tabs)/'` ใน `login.tsx`, `(tabs)/_layout.tsx`, `_layout.tsx`)

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- สร้างไฟล์ `.env` (เฉพาะเมื่อต้องการเชื่อมต่อ Supabase Cloud Sync) โดยระบุคีย์:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- เครื่องมือ: Node.js (Expo SDK 58 / React Native 0.88 / TS 6.0) และ EAS CLI หากจะ build `.apk`

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **Expo Typed Routes:** Metro `--web` สร้าง `.expo/types/router.d.ts` ให้ใช้ `'/'` แทน `'/(tabs)/'` จึงเกิด TS2345 ในไฟล์เก่า 3 ไฟล์
- **SQLite Migration:** Local DB อยู่ที่ `CURRENT_DB_VERSION = 2` (เพิ่ม `rest_seconds` ใน `routine_sets` และ `workout_sets`); อย่าลืมรัน `supabase/migrations/0002_set_rest_seconds.sql` บน Supabase ด้วยเมื่อเปิด Sync
- **Video Assets:** ไฟล์ `.mp4` ใน `assets/motions/` ยังเล่นผ่าน `<video>` บน Web; บน Android Native ต้องเพิ่ม `expo-video` เมื่อถึงขั้น Build `.apk`
- **PowerShell:** เครื่อง Windows ใช้ PowerShell 5.1 ที่ไม่รองรับ `&&` ให้ใช้ `;` แทนเมื่อต่อคำสั่ง
