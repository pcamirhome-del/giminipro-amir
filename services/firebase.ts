import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getConfig } from "../utils/configStore";

// Load config synchronously from storage
const storedConfig = getConfig();
let firebaseConfig;

try {
  firebaseConfig = JSON.parse(storedConfig.firebaseConfigString);
} catch (e) {
  console.error("Invalid Firebase Config JSON", e);
  // Fallback if JSON is broken to prevent white screen
  firebaseConfig = {
      apiKey: "AIzaSyAYdWvZbTTkGlfI6vv02EFUMbw5eeF4UpU",
      projectId: "sample-firebase-adddi-app"
  };
}

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);