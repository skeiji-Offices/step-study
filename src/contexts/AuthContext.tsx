"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from "firebase/auth";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export interface SocialSummaryStats {
  exp: number;
  level: number;
  streakCount: number;
  completedScenesCount: number;
  completedTimelinesCount: number;
  totalCorrect: number;
  studyCalendar: string[];
  lastStudyDate: string | null;
}

export interface SugakuSummaryStats {
  exp: number;
  level: number;
  streakCount: number;
  masteredUnitsCount: number;
  totalCorrect: number;
  studyCalendar: string[];
  lastStudyDate: string | null;
}

export interface PortalUserData {
  uid: string;
  displayName: string;
  handleName?: string;
  avatarEmoji?: string;
  exp: number;
  level: number;
  streakCount: number;
  totalStudyTime: number;
  totalChores: number;
  studyCalendar: string[];
  lastStudyDate: string | null;
  weakWordCount: number;
  socialStats: SocialSummaryStats | null;
  sugakuStats: SugakuSummaryStats | null;
}

interface AuthContextType {
  user: User | null;
  userData: PortalUserData | null;
  loading: boolean;
  error: string | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (handleName: string, avatarEmoji?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  error: null,
  login: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<PortalUserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const userRef = doc(db, "users", currentUser.uid);
          const socialRef = doc(
            db,
            "users",
            currentUser.uid,
            "social_progress",
            "state"
          );
          const sugakuRef = doc(
            db,
            "users",
            currentUser.uid,
            "sugaku_progress",
            "state"
          );

          const [userSnap, socialSnap, sugakuSnap, weakCountSnap] =
            await Promise.all([
              getDoc(userRef),
              getDoc(socialRef).catch(() => null),
              getDoc(sugakuRef).catch(() => null),
              getCountFromServer(
                query(collection(db, `users/${currentUser.uid}/weak_words`))
              ).catch(() => null),
            ]);

          let baseData: Record<string, unknown>;
          if (!userSnap.exists()) {
            baseData = {
              uid: currentUser.uid,
              displayName: currentUser.displayName || "User",
              photoURL: currentUser.photoURL,
              email: currentUser.email,
              createdAt: serverTimestamp(),
              lastLoginAt: serverTimestamp(),
              totalStudyTime: 0,
              totalChores: 0,
              exp: 0,
              level: 1,
              streakCount: 0,
              lastStudyDate: null,
              studyCalendar: [],
              dailyMission: null,
              lastMissionDate: null,
            };
            await setDoc(userRef, baseData);
          } else {
            await setDoc(
              userRef,
              { lastLoginAt: serverTimestamp() },
              { merge: true }
            );
            baseData = userSnap.data();
          }

          let socialStats: SocialSummaryStats | null = null;
          if (socialSnap && socialSnap.exists()) {
            const sd = socialSnap.data();
            socialStats = {
              exp: typeof sd.exp === "number" ? sd.exp : 0,
              level: typeof sd.level === "number" ? sd.level : 1,
              streakCount:
                typeof sd.streakCount === "number" ? sd.streakCount : 0,
              completedScenesCount: sd.completedScenes
                ? Object.keys(sd.completedScenes as Record<string, unknown>)
                    .length
                : 0,
              completedTimelinesCount: sd.completedTimelines
                ? Object.keys(sd.completedTimelines as Record<string, unknown>)
                    .length
                : 0,
              totalCorrect:
                typeof sd.totalCorrect === "number" ? sd.totalCorrect : 0,
              studyCalendar: Array.isArray(sd.studyCalendar)
                ? (sd.studyCalendar as string[])
                : [],
              lastStudyDate:
                typeof sd.lastStudyDate === "string" ? sd.lastStudyDate : null,
            };
          }

          let sugakuStats: SugakuSummaryStats | null = null;
          if (sugakuSnap && sugakuSnap.exists()) {
            const md = sugakuSnap.data();
            const unitsObj = (md.units ?? {}) as Record<
              string,
              { streak?: number }
            >;
            const masteredUnitsCount = Object.values(unitsObj).filter(
              (u) => (u?.streak ?? 0) >= 2
            ).length;
            sugakuStats = {
              exp: typeof md.exp === "number" ? md.exp : 0,
              level: typeof md.level === "number" ? md.level : 1,
              streakCount:
                typeof md.streakCount === "number" ? md.streakCount : 0,
              masteredUnitsCount,
              totalCorrect:
                typeof md.totalCorrect === "number" ? md.totalCorrect : 0,
              studyCalendar: Array.isArray(md.studyCalendar)
                ? (md.studyCalendar as string[])
                : [],
              lastStudyDate:
                typeof md.lastStudyDate === "string" ? md.lastStudyDate : null,
            };
          }

          setUserData({
            uid: currentUser.uid,
            displayName:
              (baseData.displayName as string) ||
              currentUser.displayName ||
              "User",
            handleName: (baseData.handleName as string) || undefined,
            avatarEmoji: (baseData.avatarEmoji as string) || undefined,
            exp: typeof baseData.exp === "number" ? baseData.exp : 0,
            level: typeof baseData.level === "number" ? baseData.level : 1,
            streakCount:
              typeof baseData.streakCount === "number"
                ? baseData.streakCount
                : 0,
            totalStudyTime:
              typeof baseData.totalStudyTime === "number"
                ? baseData.totalStudyTime
                : 0,
            totalChores:
              typeof baseData.totalChores === "number"
                ? baseData.totalChores
                : 0,
            studyCalendar: Array.isArray(baseData.studyCalendar)
              ? (baseData.studyCalendar as string[])
              : [],
            lastStudyDate:
              typeof baseData.lastStudyDate === "string"
                ? baseData.lastStudyDate
                : null,
            weakWordCount: weakCountSnap ? weakCountSnap.data().count : 0,
            socialStats,
            sugakuStats,
          });
        } catch (e: unknown) {
          console.error("Firestore sync error:", e);
          setError("学習データの読み込みに失敗しました。");
        }
      } else {
        setUserData(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (e: unknown) {
      console.error("Login Error:", e);
      setError(
        e instanceof Error ? e.message : "Googleログインに失敗しました。"
      );
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUserData(null);
  };

  const updateProfile = async (rawHandleName: string, avatarEmoji?: string) => {
    if (!user) throw new Error("ログインが必要です。");

    const cleaned = rawHandleName.replace(/[\x00-\x1F\x7F]/g, "").trim();
    if (!cleaned) {
      throw new Error("ハンドルネームを入力してください。");
    }
    if (cleaned.length > 16) {
      throw new Error("ハンドルネームは16文字以内で入力してください。");
    }

    const userRef = doc(db, "users", user.uid);
    const emojiVal = avatarEmoji?.trim() || "";

    await setDoc(
      userRef,
      {
        handleName: cleaned,
        avatarEmoji: emojiVal,
        profileUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    setUserData((prev) =>
      prev
        ? {
            ...prev,
            handleName: cleaned,
            avatarEmoji: emojiVal,
          }
        : prev
    );
  };

  return (
    <AuthContext.Provider
      value={{ user, userData, loading, error, login, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
};
