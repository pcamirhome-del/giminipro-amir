export interface AppConfig {
  appName: string;
  firebaseConfigString: string;
  geminiApiKey: string;
}

const DEFAULT_FIREBASE = JSON.stringify({
  apiKey: "AIzaSyAMvgCiPqSmSMYLHBP5abVaEnCc3ej18AA",
  authDomain: "gimi-e0d0b.firebaseapp.com",
  databaseURL: "https://gimi-e0d0b-default-rtdb.firebaseio.com",
  projectId: "gimi-e0d0b",
  storageBucket: "gimi-e0d0b.firebasestorage.app",
  messagingSenderId: "606312857123",
  appId: "1:606312857123:web:4f14f37bd05c7022affb96",
  measurementId: "G-JJQ191HYHD"
}, null, 2);

// Updated storage key to force refresh defaults for existing users
const STORAGE_KEY = 'gemini_amir_pro_config_v3';

export const getConfig = (): AppConfig => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return {
        appName: parsed.appName || "Gemini Amir pro",
        firebaseConfigString: parsed.firebaseConfigString || DEFAULT_FIREBASE,
        geminiApiKey: parsed.geminiApiKey || ""
      };
    } catch (e) {
      console.error("Config parse error", e);
    }
  }
  return {
    appName: "Gemini Amir pro",
    firebaseConfigString: DEFAULT_FIREBASE,
    geminiApiKey: ""
  };
};

export const saveConfig = (config: AppConfig) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
};

export const resetConfig = () => {
  localStorage.removeItem(STORAGE_KEY);
};