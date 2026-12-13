"use strict";

const {
    Gamestone,
    GamestoneAttachment,
    Attachment,
    sequelize,
} = require("../../../models");

const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");

/* The model's paranoid flag has no effect (timestamps are off), so deleted rows
   are filtered by hand, and the order the admin chose is applied everywhere. */
const LIVE = { deleted_at: null };
const ORDER = [["sort_order", "ASC"], ["created_at", "DESC"]];
const SUB_ORDER = [{ model: Gamestone, as: "sub_items" }, "sort_order", "ASC"];
const SUB_ORDER_2 = [{ model: Gamestone, as: "sub_items" }, "created_at", "DESC"];

/** New gemstones go to the end of their family (or of the page). */
const nextSortOrder = async (parentId, transaction) => {
    const max = await Gamestone.max("sort_order", {
        where: { ...LIVE, parent_id: parentId || null },
        transaction,
    });
    return Number.isFinite(max) ? max + 1 : 0;
};

/* ===========================
   CREATE GAMESTONE
=========================== */
const createGamestone = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const {
            title,
            description,
            attachment_id,
            discovered_date,
            location,
            parent_id,
            attachments, // multiple attachments
        } = req.body;

        if (!title) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Title is required.",
            });
        }

        const gamestone = await Gamestone.create(
            {
                gamestone_id: uuidv4(),
                title,
                description,
                location,
                attachment_id: attachment_id || null,
                discovered_date,
                parent_id: parent_id || null,
                sort_order: await nextSortOrder(parent_id, t),
                created_at: new Date(),
                updated_at: new Date(),
            },
            { transaction: t }
        );

        /* ===== MULTIPLE ATTACHMENTS ===== */
        if (Array.isArray(attachments) && attachments.length > 0) {
            const rows = attachments.map((att) => ({
                gamestone_attachment_id: uuidv4(),
                gamestone_id: gamestone.gamestone_id,
                attachment_id: att.attachment_id,
                created_at: new Date(),
            }));

            await GamestoneAttachment.bulkCreate(rows, { transaction: t });
        }

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Gamestone created successfully",
            data: gamestone,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Create Gamestone Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create gamestone",
            error: error.message,
        });
    }
};

/* ===========================
   GET ALL GAMESTONES
=========================== */
const getAllGamestones = async (req, res) => {
    try {
        const { search, parent_id } = req.query;

        const whereClause = { deleted_at: null };

        if (search) {
            whereClause.title = {
                [Op.like]: `%${search}%`,
            };
        }

        if (parent_id) {
            whereClause.parent_id = parent_id;
        }

        const gamestones = await Gamestone.findAll({
            where: whereClause,
            include: [
                {
                    model: Attachment,
                    as: "attachment",
                },
                {
                    model: GamestoneAttachment,
                    as: "attachments",
                    include: [
                        {
                            model: Attachment,
                            as: "attachment",
                        },
                    ],
                },
                {
                    model: Gamestone,
                    as: "sub_items",
                    where: LIVE,
                    required: false,
                },
            ],
            order: [...ORDER, SUB_ORDER, SUB_ORDER_2],
        });

        return res.status(200).json({
            success: true,
            message: "Gamestones fetched successfully",
            count: gamestones.length,
            data: gamestones,
        });
    } catch (error) {
        console.error("Fetch Gamestones Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch gamestones",
            error: error.message,
        });
    }
};

/* ===========================
   GET GAMESTONE BY ID
=========================== */
const getGamestoneById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid gamestone ID.",
            });
        }

        const gamestone = await Gamestone.findByPk(id, {
            include: [
                {
                    model: Attachment,
                    as: "attachment",
                },
                {
                    model: GamestoneAttachment,
                    as: "attachments",
                    include: [
                        {
                            model: Attachment,
                            as: "attachment",
                        },
                    ],
                },
                {
                    model: Gamestone,
                    as: "sub_items",
                    where: LIVE,
                    required: false,
                    include: [
                        {
                            model: Attachment,
                            as: "attachment",
                        },
                        {
                            model: GamestoneAttachment,
                            as: "attachments",
                            include: [
                                {
                                    model: Attachment,
                                    as: "attachment",
                                },
                            ],
                        },
                    ],
                },
                {
                    model: Gamestone,
                    as: "parent",
                },
            ],
            order: [SUB_ORDER, SUB_ORDER_2],
        });

        if (!gamestone) {
            return res.status(404).json({
                success: false,
                message: "Gamestone not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Gamestone fetched successfully",
            data: gamestone,
        });
    } catch (error) {
        console.error("Get Gamestone Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch gamestone",
            error: error.message,
        });
    }
};

/* ===========================
   UPDATE GAMESTONE
=========================== */
const updateGamestone = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const { id } = req.params;

        const gamestone = await Gamestone.findByPk(id, {
            transaction: t,
        });

        if (!gamestone) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Gamestone not found.",
            });
        }

        const {
            title,
            description,
            attachment_id,
            discovered_date,
            location,
            parent_id,
            attachments,
        } = req.body;

        await gamestone.update(
            {
                title,
                description,
                attachment_id,
                discovered_date,
                location,
                parent_id,
                updated_at: new Date(),
            },
            { transaction: t }
        );

        /* ===== UPDATE MULTIPLE ATTACHMENTS ===== */
        if (Array.isArray(attachments)) {
            await GamestoneAttachment.destroy({
                where: { gamestone_id: id },
                transaction: t,
            });

            const rows = attachments.map((att) => ({
                gamestone_attachment_id: uuidv4(),
                gamestone_id: id,
                attachment_id: att.attachment_id,
                created_at: new Date(),
            }));

            await GamestoneAttachment.bulkCreate(rows, {
                transaction: t,
            });
        }

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Gamestone updated successfully",
            data: gamestone,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Update Gamestone Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update gamestone",
            error: error.message,
        });
    }
};

/* ===========================
   DELETE GAMESTONE (SOFT)
=========================== */
const deleteGamestone = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const { id } = req.params;

        const gamestone = await Gamestone.findByPk(id, {
            transaction: t,
        });

        if (!gamestone) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Gamestone not found.",
            });
        }

        const now = new Date();
        await gamestone.update(
            { deleted_at: now },
            { transaction: t }
        );
        // Its sub-classes go with it, so none are left without a family.
        await Gamestone.update(
            { deleted_at: now },
            { where: { ...LIVE, parent_id: id }, transaction: t }
        );

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Gamestone deleted successfully (soft delete)",
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Delete Gamestone Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete gamestone",
            error: error.message,
        });
    }
};

/* ===========================
   REORDER GAMESTONES
   Body: { ids: [...] } — siblings in their new order.
=========================== */
const reorderGamestones = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const { ids } = req.body;

        const rows = await Gamestone.findAll({
            where: { ...LIVE, gamestone_id: ids },
            attributes: ["gamestone_id", "parent_id"],
            transaction: t,
        });
        if (rows.length !== ids.length) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Some gemstones were not found. Reload the page and try again." });
        }
        if (new Set(rows.map((r) => r.parent_id ?? "")).size > 1) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Only gemstones in the same family can be reordered together." });
        }

        await Promise.all(ids.map((gid, index) =>
            Gamestone.update({ sort_order: index }, { where: { gamestone_id: gid }, transaction: t })
        ));

        await t.commit();

        return res.status(200).json({ success: true, message: "Order saved" });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Reorder Gamestones Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to save the order",
            error: error.message,
        });
    }
};

module.exports = {
    reorderGamestones,
    createGamestone,
    getAllGamestones,
    getGamestoneById,
    updateGamestone,
    deleteGamestone,
};