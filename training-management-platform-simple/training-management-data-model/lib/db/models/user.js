const { Model, DataTypes } = require("sequelize");

class User extends Model {
    static initModel(sequelize) {
        User.init(
            {
                id: {
                    type: DataTypes.UUID,
                    defaultValue: DataTypes.UUIDV4,
                    primaryKey: true
                },
                name: {
                    type: DataTypes.STRING(100),
                    allowNull: false,
                    validate: { len: [2, 100] },
                    set(value) {
                        this.setDataValue("name", value.trim());
                    }
                },
                email: {
                    type: DataTypes.STRING(150),
                    allowNull: false,
                    unique: true,
                    validate: { isEmail: true },
                    set(value) {
                        this.setDataValue("email", value.trim().toLowerCase());
                    }
                },
                password: {
                    type: DataTypes.STRING(60),
                    allowNull: false
                },
                role: {
                    type: DataTypes.STRING(20),
                    allowNull: false,
                    defaultValue: "user",
                    validate: { isIn: [["admin", "user"]] }
                }
            },
            {
                sequelize,
                modelName: "User",
                tableName: "users",
                timestamps: true,
                underscored: true,
                paranoid: true,
                defaultScope: {
                    attributes: { exclude: ["password"] }
                },
                scopes: {
                    withPassword: { attributes: { include: ["password"] } }
                }
            }
        );
        return User;
    }

    static associate() {}
}

module.exports = User;
