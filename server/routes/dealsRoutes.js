import express from "express";
import { getDealsController, refreshDealsController } from "../controllers/dealsController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

/*
    GET /api/deals
    Public storefront route
    Optional query params: ?category=Laptops&platform=Flipkart
*/
router.get("/", getDealsController);

/*
    POST /api/deals/refresh
    Protected route - forces live SerpAPI fetch & Firestore sync (with 5-min cooldown)
*/
router.post("/refresh", verifyToken, refreshDealsController);

export default router;
