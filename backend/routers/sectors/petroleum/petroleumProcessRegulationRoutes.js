const express = require("express");
const router = express.Router();

const {
    validateCreatePetroleumRegulationProcess,
    validateUpdatePetroleumRegulationProcess,
} = require("../../../validators/sectors/petroleum/petroleumRegulationProcessValidator");

const {
    authenticateToken,
    checkPermission,
} = require("../../../middlewares/authMiddleware");

const {
    createPetroleumRegulationProcess,
    getAllPetroleumRegulationProcesses,
    getPetroleumRegulationProcessById,
    updatePetroleumRegulationProcess,
    deletePetroleumRegulationProcess,
    togglePublishPetroleumRegulationProcess,
} = require("../../../controllers/sectors/petroleum/petroleumRegulationProcessController");


router.post(
    "/",
    authenticateToken,
    checkPermission("petroleum_regulation_processes", "create"),
    validateCreatePetroleumRegulationProcess,
    createPetroleumRegulationProcess
);

router.get("/", getAllPetroleumRegulationProcesses);

router.get("/:id", getPetroleumRegulationProcessById);

router.put(
    "/:id",
    authenticateToken,
    checkPermission("petroleum_regulation_processes", "update"),
    validateUpdatePetroleumRegulationProcess,
    updatePetroleumRegulationProcess
);

router.put(
    "/:id/publish",
    authenticateToken,
    checkPermission("petroleum_regulation_processes", "update"),
    togglePublishPetroleumRegulationProcess
);

router.delete(
    "/:id",
    authenticateToken,
    checkPermission("petroleum_regulation_processes", "delete"),
    deletePetroleumRegulationProcess
);

module.exports = router;