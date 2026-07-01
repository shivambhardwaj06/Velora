import { adminAuth } from "../config/firebaseAdmin.js";

export const verifyToken = async (req, res, next) => {

    try {

        // Read Authorization header
        const authHeader = req.headers.authorization;

        // Header missing
        if (!authHeader) {

            return res.status(401).json({
                success: false,
                message: "Authorization header is missing."
            });

        }

        // Check Bearer format
        if (!authHeader.startsWith("Bearer ")) {

            return res.status(401).json({
                success: false,
                message: "Invalid authorization format."
            });

        }

        // Extract token
        const token = authHeader.split(" ")[1];

        // Verify Firebase ID Token
        const decodedToken = await adminAuth.verifyIdToken(token);

        // Store only required user information
        req.user = {
            uid: decodedToken.uid,
            email: decodedToken.email
        };

        next();

    } catch (error) {

        console.error("[Auth Middleware]", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });

    }

};