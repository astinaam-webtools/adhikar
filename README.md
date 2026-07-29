# অধিকার (Adhikar) 🇧🇩

> **Offline-First Civic Safety & Legal SOS App for Bangladesh**  
> *Submitted for [JRABD Hackathon 2026](https://hackathon2026.jrabd.org/)*

---

## 📌 About Adhikar

**Adhikar (অধিকার)** is an offline-first mobile application designed to empower citizens in Bangladesh with immediate access to legal rights, emergency assistance, and secure evidence storage — even in areas with zero internet connectivity.

In emergency or low-connectivity situations, citizens need reliable access to legal guidance, local emergency contacts, and trusted location-sharing features without depending on online APIs or external server uptime.

---

## ✨ Key Features

- 🚨 **Emergency SOS & Instant Alert**: Quickly compose emergency SMS alerts with precise GPS coordinates to trusted contacts using `expo-sms`.
- ⚖️ **Offline Legal & Civic Knowledge Base**: Searchable offline database (powered by SQLite) containing Bangladeshi laws, citizen rights, legal FAQS, and emergency contact directories.
- 🤖 **On-Device AI Assistant**: Embedded lightweight on-device LLM (`expo-litert-lm` + Gemma 4 E2B) for intelligent legal guidance and query answering completely offline.
- 📁 **Secure Evidence Vault**: Store incident reports, photos, and audio recordings safely on local device storage (`expo-file-system`).
- 🌐 **Primary Bengali UI**: Native localized interface tailored for accessibility across Bangladesh.

---

## 🛠️ Technology Stack

- **Framework**: [Expo SDK 57](https://expo.dev) + React Native 0.86 + React 19.2 (TypeScript)
- **Database & Storage**: SQLite (`expo-sqlite`) + `@react-native-async-storage/async-storage`
- **On-Device AI**: `expo-litert-lm` (LiteRT runtime with Gemma 4 E2B model)
- **Hardware & Native Integration**: `expo-location`, `expo-sms`, `expo-file-system`, `expo-av`, `expo-image-picker`
- **Styling & Navigation**: React Navigation, Lucide React Native, Custom Dark Design System (`#090D16` / `#10B981`)

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn
- Expo Go or Expo Development Client (`npx expo start`)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/astinaam-webtools/adhikar.git
   cd adhikar
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm start
   ```

---

## 📜 License

This project is licensed under the [MIT License](LICENSE).

---

<p align="center">
  Built with ❤️ for <b>JRABD Hackathon 2026</b>
</p>
