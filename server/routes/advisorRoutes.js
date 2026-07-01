import express from "express";
import { advisorController, advisorUsageController } from "../controllers/advisorController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

/*
    GET /api/advisor/usage
    Protected Route
    Returns remaining daily usage count
*/
router.get(
    "/usage",
    verifyToken,
    advisorUsageController
);

/*
    POST /api/advisor
...

    Protected Route

    Headers:
    Authorization: Bearer <Firebase ID Token>

    Body:
    {
        "query":"Need a laptop under ₹70000"
    }
*/

router.post(
    "/",
    verifyToken,
    advisorController
);

export default router;