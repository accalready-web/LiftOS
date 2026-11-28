# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-11-28 | **Phase:** `Phase 2 Complete (Step 2.1–2.5 Done) → Phase 3 / Polish Ready`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ตามแผน `docs/03_TASKS.md`
- **งานถัดไป (เลือกตามความต้องการผู้ใช้):**
  - **ตัวเลือก A (ปรับแต่ง UI/ภาษา):** เพิ่มระบบสลับภาษา ไทย/อังกฤษ (ผู้ใช้สอบถามไว้) และแก้ TypeScript typed-route `'/(tabs)/'` → `'/'` ใน `app/(auth)/login.tsx`, `app/(tabs)/_layout.tsx`, `app/_layout.tsx`
  - **ตัวเลือก B (Phase 3 — Testing & Polish):** ทำ `docs/03_TASKS.md` Step 3.1–3.3 (Automated tests, UX/Offline/Sync verification, และ Build `.apk` ด้วย EAS)

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `src/services/workoutService.ts` — คำนวณ Volume/Sets, แปลง `kg`/`lbs`, ดึง `Previous` performance, `buildDraftFromRoutine`, `commitActiveWorkout`
- `src/stores/useActiveWorkoutStore.ts` — จัดการ Active Workout + Auto-save ลง `active_workout_draft` + ควบคุม Rest Timer & Notification
- `src/components/workout/{SetTypeBadge,SetRow,ExerciseCard}.tsx` — ตารางบันทึก Set แบบกดมือเดียวในยิม (ปุ่ม `✓` 44×44, แตะ `Previous` เพื่อกรอกค่าเดิม, เปิด Plate Calc)
- `app/workout/active.tsx` — หน้า Active Workout Logger (Elapsed timer, Live Volume/Sets, Finish Summary Modal, Discard, Add Exercise)
- `src/lib/notifications.ts` & `src/components/workout/RestTimerBar.tsx` — นับถอยหลังเวลาพักแบบอ้างอิง Timestamp + Android Notification Channel + Web Audio/Notification + `-15s`/`+15s`/`Skip`
- `src/utils/plateCalculator.ts` & `src/components/workout/PlateCalculatorModal.tsx` — คำนวณแผ่นน้ำหนักต่อข้าง (`kg`/`lbs`) + แสดงภาพแผ่นสีมาตรฐาน
- `src/services/historyService.ts` & `src/components/history/WorkoutDetailView.tsx` — ดู/แก้ไข/ลบประวัติการซ้อม + `Save as Routine`
- `app/(tabs)/history.tsx` & `app/history/[id].tsx` — หน้า History (Master-Detail บน Desktop Web / List → Detail บน Mobile)
- `src/services/portabilityService.ts` — Export JSON/CSV และ Import JSON / Hevy CSV
- `app/(tabs)/settings.tsx` — หน้าตั้งค่าครบชุด (Theme, Unit, Rest Timer, Barbell/Plates, Sync, Import/Export, Account)
- `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx` — เชื่อม `MiniWorkoutBar`, Draft hydration, ปุ่ม `Start Empty Workout` / `Start Routine` และลงทะเบียน route `workout/active`, `history/[id]`
- `STATUS.md` — อัปเดตสถานะ Phase 2 เสร็จสมบูรณ์แล้ว

## 3. สถานะการรันและ Build (App & Build Status)
- **ผ่านแล้ว:** Planning (Phase 01–03) + Phase 1 (Step 1.1–1.4) + Phase 2 (Step 2.1–2.5)
- **Expo Web:** รันทดสอบได้ด้วย `npx expo start --web` (`http://localhost:8081`)
- **Static Check:** `npx tsc --noEmit` ผ่าน 0 errors ในไฟล์ใหม่ของ Step 2.3–2.5 ทั้งหมด (มี error เดิม 5 จุดเรื่อง `'/(tabs)/'` ใน `login.tsx`, `(tabs)/_layout.tsx`, `_layout.tsx` หลัง Metro สร้าง `.expo/types/router.d.ts` ใหม่)

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- สร้างไฟล์ `.env` (เฉพาะเมื่อต้องการเชื่อมต่อ Supabase Cloud Sync) โดยระบุคีย์:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- เครื่องมือ: Node.js (สำหรับ Expo SDK 58 / React Native 0.88 / TS 6.0) และ EAS CLI หากจะ build `.apk`

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **Expo Typed Routes:** Metro ที่รัน `--web` สร้าง `.expo/types/router.d.ts` ให้ใช้ `'/'` แทน `'/(tabs)/'` จึงเกิด TS2345 ในไฟล์เก่า 3 ไฟล์ (`login.tsx`, `(tabs)/_layout.tsx`, `_layout.tsx`)
- **Settings Store Key:** ใช้ชื่อ `defaultWeightUnit` (camelCase) ไม่ใช่ `default_weight_unit`
- **System Exercises FK:** ท่าพื้นฐานใน `seedExercises.json` ใช้ `user_id: null` และ `sync_status: 'synced'` เพื่อไม่ให้ติด RLS ตอน Push
- **PowerShell:** เครื่อง Windows ใช้ PowerShell 5.1 ที่ไม่รองรับ `&&` ให้ใช้ `;` แทนเมื่อต่อคำสั่ง
