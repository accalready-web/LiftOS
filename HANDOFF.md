# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-12-01 | **Phase:** `Phase 3 — Cross-Platform Deployment (Routine & Exercise UX Polish + 445 Thumbnails)`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ให้ใช้งานได้จริงทั้ง PC, Android และ iOS
- **งานถัดไป (ทำทันทีเมื่อเปิดแชทใหม่):**
  1. **Re-export Web (`dist/`):** รัน `npx expo export --platform web --clear` แล้วอัปโหลด `dist/` ขึ้น Cloudflare Pages เพื่อให้ได้ฟีเจอร์ล่าสุด (รูป Screenshot ท่า, กดดู Motion จากหน้า Edit Routine/Picker, Note ขึ้นบรรทัดใหม่, เลื่อนลำดับ Routine)
  2. **Build Android `.apk` รอบใหม่ (ถ้าต้องการอัปเดตมือถือ):** รัน `npx eas-cli build --platform android --profile preview` (`BypassSandbox: true`) — ค่า Supabase Env บน EAS `preview` ตั้งไว้แล้ว

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `assets/motion-thumbs/**/*.jpg`, `src/constants/exerciseThumbs.ts` — ใช้ FFmpeg ดึงภาพนิ่ง `120px` ครบ `445 / 445` ท่า (`0.47 MB`) พร้อมไฟล์แมป `EXERCISE_THUMBS`
- `app/routine/[id].tsx` — กดรูป/ชื่อท่าเพื่อเปิด `/exercises/[id]` ดู Motion ได้ และแก้ช่อง Note ของแต่ละท่าให้เป็น `multiline` ขยายความสูงอัตโนมัติ
- `src/components/exercise/ExercisePicker.tsx` — แสดงรูป Screenshot หน้าชื่อท่า (`42×42`), เพิ่มปุ่ม Play เปิดดู Motion Modal ก่อนกด Add
- `src/services/routineService.ts`, `src/components/routine/RoutineCard.tsx`, `app/(tabs)/index.tsx` — เพิ่ม `reorderRoutines()` และปุ่มลูกศรขึ้น-ลง (`▲`/`▼`) เลื่อนลำดับ Routine ในหน้า Workout

## 3. สถานะการรันและ Build (App & Build Status)
- **Static Check:** `npx tsc --noEmit` ผ่าน **0 errors**
- **Supabase & EAS Env:** ตั้งค่า `EXPO_PUBLIC_SUPABASE_URL` และ `EXPO_PUBLIC_SUPABASE_ANON_KEY` บน EAS `preview` แล้ว
- **Android APK:** Build รอบก่อนสำเร็จแล้ว (`https://expo.dev/accounts/unclestyle/projects/liftos/builds/3429badf-4c46-46a6-bf8c-f4aef9d02bfd`) แต่ยังไม่มี UX 4 รายการล่าสุดที่เพิ่งแก้เพิ่ม
- **Web (`dist/`):** รอ Re-export ใหม่หลังแก้ UX รอบนี้แล้วอัปขึ้น Cloudflare Pages

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- สร้างไฟล์ `.env` (ไม่อยู่ใน Git) โดยระบุคีย์:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- ล็อกอิน `npx eas-cli login` (บัญชี `@unclestyle`) ก่อนสั่ง Build `.apk`
- เครื่องนี้ติดตั้ง `FFmpeg 9.1` (`Gyan.FFmpeg`) แล้ว

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **Case-sensitive paths in Metro:** ชื่อโฟลเดอร์ใน `exerciseVideos.ts` และ `exerciseThumbs.ts` ต้องตรงตัวพิมพ์ใหญ่-เล็กกับดิสก์ 100% ไม่งั้น `expo export` จะหาไฟล์ไม่เจอ
- **Expo CLI บน Windows Sandbox:** คำสั่ง `npx expo ...` / `npx eas-cli ...` ต้องรันนอก sandbox (`BypassSandbox: true`) เพื่อเข้าถึงเครือข่ายและ `~/.expo`, PowerShell 5.1 ให้ใช้ `;` แทน `&&`
- **Android `TextInput` & Notifications:** คง `multiline={false}`, `scrollEnabled={false}`, `paddingVertical: 0`, `includeFontPadding: false` (สำหรับช่องตัวเลข) และ `try/catch` รอบ `notifications.ts` ไว้เสมอ
