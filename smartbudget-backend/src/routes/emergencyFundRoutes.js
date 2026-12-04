import express from "express";
import { getEmergencyFund, saveEmergencyFund } from "../config/controllers/emergencyFundController.js";

// Mounted under /api/savings, which already requires a signed-in user.
const router = express.Router();

router.get("/", getEmergencyFund);
router.put("/", saveEmergencyFund);

export default router;
