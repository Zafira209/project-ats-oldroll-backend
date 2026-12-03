
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/dbCloudinary";

const register = async (req: Request, res: Response) => {
    try {
        const { nama, email, password } = req.body;

        if (!nama || !email || !password) {
            return res.status(400).json({
                message: "Nama, email, dan password wajib diisi"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password minimal 8 karakter"
            });
        }

        const [existingUser] = await db.execute<RowDataPacket[]>(
            "SELECT id_user FROM users WHERE email = ?",
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: "Email sudah terdaftar"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.execute<ResultSetHeader>(
            `INSERT INTO users (nama, email, password, role)
             VALUES (?, ?, ?, 'customer')`,
            [nama, email, hashedPassword]
        );

        return res.status(201).json({
            message: "Registrasi berhasil"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
};

const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email dan password wajib diisi"
            });
        }

        const [rows] = await db.execute<RowDataPacket[]>(
            "SELECT * FROM users WHERE email = ?",
            [email]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                message: "Email atau password salah"
            });
        }

        const user = rows[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Email atau password salah"
            });
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error("JWT_SECRET belum diatur di .env");
        }

        const token = jwt.sign(
            {
                id_user: user.id_user,
                role: user.role
            },
            secret,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            message: "Login berhasil",
            token,
            user: {
                id_user: user.id_user,
                nama: user.nama,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
};

export { register, login };
