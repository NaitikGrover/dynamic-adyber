<div align="center">

<img src="build/icon.png" alt="Dynamic Adyber Icon" width="84" height="84" />

# Dynamic Adyber

**Dynamic Island Control Center, Fullscreen Music Screen, Desktop Widgets, 4K Wallpapers & Quick Tools for Windows.**

[![Version v2.1.0](https://img.shields.io/badge/Version-v2.1.0-0b0b0e?style=for-the-badge&labelColor=141419&logo=github&logoColor=ffffff)](https://github.com/NaitikGrover/dynamic-adyber/releases)
[![License: Freeware](https://img.shields.io/badge/License-Freeware-0b0b0e?style=for-the-badge&labelColor=141419&logo=opensourceinitiative&logoColor=ffffff)](LICENSE)
[![Platform: Windows 10/11](https://img.shields.io/badge/Windows-10%20%2F%2011-0b0b0e?style=for-the-badge&labelColor=141419&logo=windows&logoColor=ffffff)](https://github.com/NaitikGrover/dynamic-adyber/releases)
[![Electron 45](https://img.shields.io/badge/Electron-45-0b0b0e?style=for-the-badge&labelColor=141419&logo=electron&logoColor=ffffff)](https://www.electronjs.org/)
[![React 19](https://img.shields.io/badge/React-19-0b0b0e?style=for-the-badge&labelColor=141419&logo=react&logoColor=ffffff)](https://react.dev/)

<br /><br />

<img src="build/banner.jpg" alt="Dynamic Adyber Banner" width="100%" />

</div>

---

## What It Does

<table>
<tr>
<td width="50%">

### Fullscreen Music Screen (`v2.1`)
Immersive ambient now-playing experience that hides the notch and fills your display with **1200×1200** artwork (via iTunes Search API) and **3 modes**: **Lyrics** (synced LRCLIB), **Cover Focus**, and **Kinetic Word-by-Word** with a glowing perimeter flame streak.

</td>
<td width="50%">

### Desktop Widgets Suite (`v2.0`)
Draggable, corner-resizable transparent widgets with a clean Bento library: **Weather** (6 custom pixel-art backgrounds + 3-day outlook), **Music** (live waveform bars), **Screen Time** (14×4 dot matrix), **Calendar**, transparent **Time**, and circular analog **Clock**.

</td>
</tr>
<tr>
<td width="50%">

### 4K & Live Video Wallpapers (`v2.0`)
Search free SFW **4K/HD** wallpapers (Wallhaven) and looping **live video** backgrounds, or upload your own images/videos. Previews load instantly with zero bundled media bloat—files download only when you apply them.

</td>
<td width="50%">

### Notch, Pill & Liquid Glass
Switch between top-edge **Notch** or floating **Pill** with **Dark**, **Light**, **Glass**, and **Custom** themes. Choose animated **Avatars** (Eyes, Legs, Tail, or custom uploads) and drag-and-drop **Closed Pill** & **Extended Menu** slots.

</td>
</tr>
<tr>
<td width="50%">

### Quick Command & File Shelf
Press **`Alt + Shift`** to launch apps, open folders, calculate math, convert units, or run `> terminal` commands. Drop local files, folders, or browser images straight onto the notch shelf to hold and drag across apps.

</td>
<td width="50%">

### Recorder, Clipboard & Tools
Record **Screen**, **Window**, or **Region** (with Mic), snip screenshots, extract **OCR text**, pick **HEX colors**, scan **QR codes**, run **PC Booster**, manage searchable **Clipboard** history, and take notes in **Notepad**.

</td>
</tr>
</table>

---

## Quick Start

1. Download **`Dynamic Adyber Setup 2.1.0.exe`** from [**Releases**](https://github.com/NaitikGrover/dynamic-adyber/releases)
2. Run the installer and pick your **Shape**, **Theme**, and **Permissions** in onboarding
3. Tap **`Alt + Shift`** anytime for Quick Command, hover the top notch, or open **Settings → Music Screen** / **Widgets**

---

<details>
<summary><b>Keyboard Shortcuts</b> (customizable in Settings → Hotkeys)</summary>

<br />

| Action | Shortcut |
| :--- | :--- |
| Toggle Island | `Alt + Space` |
| Quick Command | `Alt + Shift` or `Ctrl + Shift + Space` |
| Open Clipboard | `Ctrl + Shift + V` |
| Write a Note | `Ctrl + Shift + N` |
| Take Snip / Screenshot | `Ctrl + Shift + S` |
| Start Screen Recording | `Ctrl + Shift + R` |
| Color Picker | `Ctrl + Shift + C` |
| Screen Text (OCR) | `Ctrl + Shift + T` |
| QR Scanner | `Ctrl + Shift + Q` |
| Play / Pause Media | `Alt + P` |
| Toggle Desktop Widgets | `Ctrl + Alt + W` |
| Open Settings | `Ctrl + Alt + S` |

</details>

<details>
<summary><b>Build from Source</b> (Node.js 20+ & Windows 10/11)</summary>

<br />

```bash
npm install
npm run dev       # Vite + Electron dev mode
npm run build     # TypeScript + Vite production bundle
npm run dist:win  # Build Windows NSIS installer into release/
```

</details>

---

<div align="center">

Contributions & bug reports welcome · [Report a Bug](https://github.com/NaitikGrover/dynamic-adyber/issues) · Free to use, no modification or resale ([LICENSE](LICENSE))

</div>
