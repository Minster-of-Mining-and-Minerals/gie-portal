const express = require("express");
const router = express.Router();

const {
    validateCreatePetroleumObjective,
    validateUpdatePetroleumObjective,
} = require("../../../validators/sectors/petroleum/petroleumValidator");

const {
    authenticateToken,
    checkPermission,
} = require("../../../middlewares/authMiddleware");

const {
    createPetroleumObjective,
    getAllPetroleumObjectives,
    getPetroleumObjectiveById,
    updatePetroleumObjective,
    deletePetroleumObjective,
} = require("../../../controllers/sectors/petroleum/petroleumController");

/* ===========================
   PETROLEUM OBJECTIVE CRUD
=========================== */

router.post(
    "/",
    authenticateToken,
    checkPermission("petroleum_processes", "create"),
    validateCreatePetroleumObjective,
    createPetroleumObjective
);

router.get("/", getAllPetroleumObjectives);

router.get("/:id", getPetroleumObjectiveById);

router.put(
    "/:id",
    authenticateToken,
    checkPermission("petroleum_processes", "update"),
    validateUpdatePetroleumObjective,
    updatePetroleumObjective
);

router.delete(
    "/:id",
    authenticateToken,
    checkPermission("petroleum_processes", "delete"),
    deletePetroleumObjective
);

module.exports = router;