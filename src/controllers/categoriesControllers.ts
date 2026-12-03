import { Request, Response } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/dbCloudinary";

interface Category extends RowDataPacket {
    id_category: number;
    nama_kategori: string;
}

// Menampilkan semua kategori
const getCategories = async (req: Request, res: Response) => {
    try {
        const [categories] = await db.execute<Category[]>(
            "SELECT * FROM categories ORDER BY id_category DESC"
        );

        return res.status(200).json({
            message: "Data kategori berhasil diambil",
            data: categories
        });
    } catch (error) {
        return res.status(500).json({
            message: "Gagal mengambil data kategori"
        });
    }
};

// Menambahkan kategori
const createCategory = async (req: Request, res: Response) => {
    try {
        const { nama_kategori } = req.body;

        if (!nama_kategori || !nama_kategori.trim()) {
            return res.status(400).json({
                message: "Nama kategori wajib diisi"
            });
        }

        const [result] = await db.execute<ResultSetHeader>(
            "INSERT INTO categories (nama_kategori) VALUES (?)",
            [nama_kategori.trim()]
        );

        return res.status(201).json({
            message: "Kategori berhasil ditambahkan",
            id_category: result.insertId
        });
    } catch (error) {
        return res.status(500).json({
            message: "Gagal menambahkan kategori"
        });
    }
};

// Mengubah kategori
const updateCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { nama_kategori } = req.body;

        if (!nama_kategori || !nama_kategori.trim()) {
            return res.status(400).json({
                message: "Nama kategori wajib diisi"
            });
        }

        const [result] = await db.execute<ResultSetHeader>(
            "UPDATE categories SET nama_kategori = ? WHERE id_category = ?",
            [nama_kategori.trim(), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Kategori tidak ditemukan"
            });
        }

        return res.status(200).json({
            message: "Kategori berhasil diubah"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Gagal mengubah kategori"
        });
    }
};

// Menghapus kategori
const deleteCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const [result] = await db.execute<ResultSetHeader>(
            "DELETE FROM categories WHERE id_category = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Kategori tidak ditemukan"
            });
        }

        return res.status(200).json({
            message: "Kategori berhasil dihapus"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Gagal menghapus kategori. Kategori mungkin sedang digunakan oleh produk."
        });
    }
};

export {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};