import { adminDb } from "../config/firebaseAdmin.js";

const COLLECTION_NAME = "usage";
const DAILY_LIMIT = 2;

/**
 * Check whether the user can still use the advisor today.
 */
export const checkUsage = async (uid) => {

    const today = new Date().toISOString().split("T")[0];

    const usageRef = adminDb
        .collection(COLLECTION_NAME)
        .doc(uid);

    const usageDoc = await usageRef.get();

    // First ever request
    if (!usageDoc.exists) {
        return true;
    }

    const usageData = usageDoc.data();

    // New day
    if (usageData.date !== today) {
        return true;
    }

    return usageData.count < DAILY_LIMIT;
};

/**
 * Get the number of remaining recommendations allowed for today.
 */
export const getRemainingUsage = async (uid) => {
    const today = new Date().toISOString().split("T")[0];
    const usageRef = adminDb
        .collection(COLLECTION_NAME)
        .doc(uid);

    const usageDoc = await usageRef.get();

    if (!usageDoc.exists) {
        return DAILY_LIMIT;
    }

    const usageData = usageDoc.data();

    if (usageData.date !== today) {
        return DAILY_LIMIT;
    }

    const remaining = DAILY_LIMIT - usageData.count;
    return remaining < 0 ? 0 : remaining;
};


/**
 * Increase today's usage count.
 * Should be called ONLY after a successful recommendation.
 */
export const consumeUsage = async (uid) => {

    const today = new Date().toISOString().split("T")[0];

    const usageRef = adminDb
        .collection(COLLECTION_NAME)
        .doc(uid);

    const usageDoc = await usageRef.get();

    // First use
    if (!usageDoc.exists) {

        await usageRef.set({
            date: today,
            count: 1
        });

        return;
    }

    const usageData = usageDoc.data();

    // New day
    if (usageData.date !== today) {

        await usageRef.set({
            date: today,
            count: 1
        });

        return;
    }

    // Same day
    await usageRef.update({
        count: usageData.count + 1
    });

};