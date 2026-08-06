const { Op } = require("sequelize");
const { Student, Department } = require("@training/training-management-data-model-simple");
const { NotFoundError, ConflictError } = require("../../../lib/errors");
const { pagination } = require("../../../utils/validation");
const logger = require("../../../configs/logger");

class StudentService {
    async department(id) {
        const row = await Department.findByPk(id);
        if (!row) throw new NotFoundError("Department not found.");
        return row;
    }
    async list(query, context = {}) {
        const { page, pageSize, limit, offset } = pagination(query);
        const where = {};
        if (query.email) where.email = { [Op.iLike]: `%${query.email}%` };
        if (query.departmentId) where.departmentId = query.departmentId;
        logger.debug("Listing students", {
            requestId: context.requestId,
            filters: {
                hasEmailFilter: Boolean(query.email),
                departmentId: query.departmentId
            },
            page,
            pageSize,
            limit,
            offset
        });
        const { rows, count } = await Student.findAndCountAll({
            where,
            include: [{ model: Department, as: "department" }],
            limit,
            offset,
            order: [["updatedAt", "DESC"]],
            distinct: true
        });
        logger.debug("Student listing completed", {
            requestId: context.requestId,
            returnedCount: rows.length,
            totalCount: count,
            page,
            pageSize
        });
        return {
            rows,
            count,
            pagination: { page, pageSize, totalPages: Math.ceil(count / pageSize) }
        };
    }
    async get(id) {
        const row = await Student.findByPk(id, {
            include: [{ model: Department, as: "department" }]
        });
        if (!row) throw new NotFoundError("Student not found.");
        return row;
    }
    async create(body, context = {}) {
        await this.department(body.departmentId);
        if (await Student.findOne({ where: { email: body.email.trim().toLowerCase() } })) {
            const error = new ConflictError("Email already exists.");
            logger.warn("Student creation rejected", {
                requestId: context.requestId,
                departmentId: body.departmentId,
                reason: "Student email already exists"
            });
            error.isLogged = true;
            throw error;
        }
        const student = await Student.create(body);
        logger.info("Student created", {
            requestId: context.requestId,
            studentId: student.id,
            departmentId: student.departmentId
        });
        return student;
    }
    async update(id, body, context = {}) {
        const row = await this.get(id);
        if (body.departmentId) await this.department(body.departmentId);
        await row.update(body);
        logger.info("Student updated", {
            requestId: context.requestId,
            studentId: id,
            changedFields: Object.keys(body)
        });
        return this.get(id);
    }
    async delete(id, context = {}) {
        const row = await this.get(id);
        await row.destroy();
        logger.info("Student deleted", {
            requestId: context.requestId,
            studentId: id,
            departmentId: row.departmentId
        });
    }
    async restore(id, context = {}) {
        const row = await Student.findByPk(id, { paranoid: false });
        if (!row) throw new NotFoundError("Student not found.");
        if (!row.deletedAt) throw new ConflictError("Student is not deleted.");
        await this.department(row.departmentId);
        await row.restore();
        logger.info("Student restored", {
            requestId: context.requestId,
            studentId: id,
            departmentId: row.departmentId
        });
        return this.get(id);
    }
}
module.exports = StudentService;
