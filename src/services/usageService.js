import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { db } from "../firebase/firebase";

export const checkUsage = async (uid) => {
  const today = new Date().toISOString().split("T")[0];

  const ref = doc(db, "usage", uid);

  const snap = await getDoc(ref);

  // First time user
  if (!snap.exists()) {
    return true;
  }

  const data = snap.data();

  // New day -> allow user
  if (data.date !== today) {
    return true;
  }

  // Today's count
  return data.count < 2;
};

export const consumeUsage = async (uid) => {
  const today = new Date().toISOString().split("T")[0];

  const ref = doc(db, "usage", uid);

  const snap = await getDoc(ref);

  // First use ever
  if (!snap.exists()) {
    await setDoc(ref, {
      date: today,
      count: 1,
    });

    return;
  }

  const data = snap.data();

  // New day
  if (data.date !== today) {
    await updateDoc(ref, {
      date: today,
      count: 1,
    });

    return;
  }

  // Same day
  await updateDoc(ref, {
    count: increment(1),
  });
};