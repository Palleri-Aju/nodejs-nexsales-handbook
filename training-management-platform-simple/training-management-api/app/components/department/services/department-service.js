const { Op } = require("sequelize");
const { Department, Student } = require("@training/training-management-data-model-simple");
const { NotFoundError, ConflictError } = require("../../../lib/errors");
const { pagination } = require("../../../utils/validation");
const logger = require("../../../configs/logger");
class DepartmentService {
    async list(query, context = {}) {
        const { page, pageSize, limit, offset } = pagination(query);
        const where = {};
        if (query.name) {
            where.name = { [Op.iLike]: `%${query.name}%` };
        }
        if (query.code) {
            where.code = { [Op.iLike]: `%${query.code}%` };
        }
        logger.debug("Listing departments", {
            requestId: context.requestId,
            filters: { name: query.name, code: query.code },
            page,
            pageSize,
            limit,
            offset
        });
        const { rows, count } = await Department.findAndCountAll({
            where,
            limit,
            offset,
            order: [["updatedAt", "DESC"]]
        });
        logger.debug("Department listing completed", {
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
        const row = await Department.findByPk(id);
        if (!row) throw new NotFoundError("Department not found.");
        return row;
    }
    async students(id, query, context = {}) {
        await this.get(id);
        const { page, pageSize, limit, offset } = pagination(query);
        const { rows, count } = await Student.findAndCountAll({
            where: { departmentId: id },
            limit,
            offset
        });
        logger.debug("Department student listing completed", {
            requestId: context.requestId,
            departmentId: id,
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
    async create(body, context = {}) {
        const code = body.code.trim().toUpperCase();
        if (await Department.findOne({ where: { code } })) {
            const error = new ConflictError("Department code already exists.");
            logger.warn("Department creation rejected", {
                requestId: context.requestId,
                departmentCode: code,
                reason: "Department code already exists"
            });
            error.isLogged = true;
            throw error;
        }
        const department = await Department.create(body);
        logger.info("Department created", {
            requestId: context.requestId,
            departmentId: department.id,
            departmentCode: department.code
        });
        return department;
    }
    async update(id, body, context = {}) {
        const row = await this.get(id);
        await row.update(body);
        logger.info("Department updated", {
            requestId: context.requestId,
            departmentId: row.id,
            changedFields: Object.keys(body)
        });
        return row;
    }
    async delete(id, context = {}) {
        const row = await this.get(id);
        const studentCount = await Student.count({ where: { departmentId: id } });
        if (studentCount > 0) {
            const error = new ConflictError("Delete or move active students first.");
            logger.warn("Department deletion rejected", {
                requestId: context.requestId,
                departmentId: id,
                reason: "Department contains active students",
                studentCount
            });
            error.isLogged = true;
            throw error;
        }
        await row.destroy();
        logger.info("Department deleted", {
            requestId: context.requestId,
            departmentId: id
        });
    }
    async restore(id, context = {}) {
        const row = await Department.findByPk(id, { paranoid: false });
        if (!row) throw new NotFoundError("Department not found.");
        if (!row.deletedAt) throw new ConflictError("Department is not deleted.");
        await row.restore();
        logger.info("Department restored", {
            requestId: context.requestId,
            departmentId: id
        });
        return row;
    }
}
module.exports = DepartmentService;
