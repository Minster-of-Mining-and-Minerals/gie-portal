const express = require("express");
const router = express.Router();

const {
    validateCreatePetroleumProcess,
    validateUpdatePetroleumProcess,
} = require("../../../validators/sectors/petroleum/petroleumProcessValidator");

const {
    authenticateToken,
    checkPermission,
} = require("../../../middlewares/authMiddleware");

const {
    createPetroleumProcess,
    getAllPetroleumProcesses,
    getPetroleumProcessById,
    updatePetroleumProcess,
    deletePetroleumProcess,
    togglePublishPetroleumProcess,
} = require("../../../controllers/sectors/petroleum/petroleumProcessController");

/* ===========================
   PETROLEUM PROCESS CRUD
=========================== */

router.post(
    "/",
    authenticateToken,
    checkPermission("petroleum_processes", "create"),
    validateCreatePetroleumProcess,
    createPetroleumProcess
);

router.get("/", getAllPetroleumProcesses);

router.get("/:id", getPetroleumProcessById);

router.put(
    "/:id",
    authenticateToken,
    checkPermission("petroleum_processes", "update"),
    validateUpdatePetroleumProcess,
    updatePetroleumProcess
);

router.put(
    "/:id/publish",
    authenticateToken,
    checkPermission("petroleum_processes", "publish"),
    togglePublishPetroleumProcess
);

router.delete(
    "/:id",
    authenticateToken,
    checkPermission("petroleum_processes", "delete"),
    deletePetroleumProcess
);

module.exports = router;