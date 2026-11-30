# LiftOS — Handoff Summary

> **อัปเดตล่าสุด:** 2026-12-01 | **Phase:** `Phase 3 — Cross-Platform Deployment (445 Videos + Web Exported + Waiting EAS Login for APK)`

## 1. เป้าหมายและงานถัดไป (Goal & Next Action)
- **เป้าหมาย:** พัฒนา **LiftOS** (Offline-First Workout Tracker ด้วย Expo + Supabase) ให้ใช้งานได้จริงทั้ง PC, Android และ iOS
- **งานถัดไป (ทำทันทีเมื่อเปิดแชทใหม่):**
  1. **อัปเดต Cloudflare Pages:** อัปโหลดโฟลเดอร์ `dist/` ชุดล่าสุด (มี 445 วิดีโอ + `.env` Supabase แล้ว) ขึ้น Cloudflare Pages
  2. **ล็อกอิน EAS และตั้งค่า Env Vars:** รัน `npx eas-cli login` (บัญชี `@unclestyle`) แล้วตั้งค่า `EXPO_PUBLIC_SUPABASE_URL` และ `EXPO_PUBLIC_SUPABASE_ANON_KEY` บน EAS Cloud (`preview`)
  3. **Build Android `.apk` รอบใหม่:** รัน `npx eas-cli build --platform android --profile preview` เพื่อให้ `.apk` ได้วิดีโอชุดใหม่ครบ 445 ท่า + รองรับ Supabase Cloud Sync

## 2. ไฟล์ที่แก้ไขล่าสุด (Recent Changes)
> รัน `git status` หรือ `git diff` เพื่อตรวจดูสถานะไฟล์จริงก่อนเริ่มงาน

- `assets/motions/{Abductors,Adductors,Calves,Cardio,Full Body,Glutes,Hamstrings,Quadriceps,Stretching,Warm Up}/*.mp4` — ปลด Read-Only และบีบอัดวิดีโอชุดใหม่ 177 ไฟล์ด้วย `h264_amf` (`125.39 MB` → `31.13 MB`)
- `src/constants/seedExercises.json` — จับคู่ท่าเดิม 28 ท่า + เพิ่มท่าใหม่ 149 ท่าพร้อมคำอธิบายภาษาไทย (รวม `446` ท่า)
- `src/constants/exerciseVideos.ts` — ผูกวิดีโอชุดใหม่ 177 ไฟล์ (รวม `445` วิดีโอ)
- `dist/` — Re-export Web static bundle (`npx expo export --platform web`) พร้อม `.env` และวิดีโอชุดใหม่ทั้งหมด
- `STATUS.md` — อัปเดตความคืบหน้า Motion Video Pack รอบ 2 และ Web Re-Export

## 3. สถานะการรันและ Build (App & Build Status)
- **Static Check:** `npx tsc --noEmit` ผ่าน **0 errors**, สคริปต์เช็กพาธวิดีโอทั้ง 445 ไฟล์ผ่านครบ
- **Supabase Cloud Sync:** โปรเจกต์ Supabase + Migrations (`0001`, `0002`) พร้อมใช้งาน และมี `.env` ในเครื่องแล้ว
- **PC & iOS Web App (PWA):** Export `dist/` รอบใหม่เสร็จแล้ว — รออัปโหลดขึ้น Cloudflare Pages
- **Android APK (`.apk`):** ยังเป็น Build เก่า — รอ `npx eas-cli login` + ตั้งค่า EAS Env Vars แล้วสั่ง Build ใหม่

## 4. สิ่งที่ต้องเช็คในเครื่องใหม่ (Machine & Env Checklist)
- รัน `npm install` หากยังไม่มี `node_modules`
- สร้างไฟล์ `.env` (ไม่อยู่ใน Git) โดยระบุคีย์:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- ล็อกอิน `npx eas-cli login` (บัญชี `@unclestyle`) ก่อนตั้งค่า EAS Env Vars และสั่ง Build `.apk`

## 5. บั๊กและข้อควรระวัง (Known Issues & Gotchas)
- **`.env` ไม่อัปโหลดไป EAS Build อัตโนมัติ:** ต้องตั้งค่า `EXPO_PUBLIC_SUPABASE_URL` และ `EXPO_PUBLIC_SUPABASE_ANON_KEY` บน EAS Cloud ด้วยไม่งั้น `.apk` จะไม่เห็น Supabase
- **ffmpeg บนเครื่องนี้:** ไม่มี `libx264` ใน `ffmpeg.exe` ของ SteelSeries (`C:\Program Files\SteelSeries\GG\apps\moments\ffmpeg.exe`) ให้ใช้ `-c:v h264_amf` แทน และปลด `IsReadOnly` ก่อนบีบอัดเสมอ
- **Expo CLI บน Windows Sandbox:** คำสั่ง `npx expo ...` / `npx eas-cli ...` ต้องรันนอก sandbox (`BypassSandbox: true`) เพื่อเขียน `~/.expo` และเข้าถึงเครือข่าย, PowerShell 5.1 ให้ใช้ `;` แทน `&&`
- **Android `TextInput` & Notifications:** คง `multiline={false}`, `scrollEnabled={false}`, `paddingVertical: 0`, `includeFontPadding: false` และ `try/catch` รอบ `notifications.ts` ไว้เสมอ
