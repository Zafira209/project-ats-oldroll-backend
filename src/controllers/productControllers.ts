
import { Request, Response } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/dbCloudinary";
import cloudinary from "../config/cloudinaryConfig";

interface Product extends RowDataPacket {
    id_product: number;
    id_category: number;
    nama_kategori: string;
    nama_produk: string;
    deskripsi: string;
    harga: number;
    stok: number;
    kondisi: string;
    gambar: string | null;
}

// MENAMPILKAN SEMUA PRODUK
const getProducts = async (req: Request, res: Response) => {
    try {
        const [products] = await db.execute<Product[]>(
            `SELECT products.*, categories.nama_kategori
             FROM products
             JOIN categories ON products.id_category = categories.id_category
             ORDER BY products.id_product DESC`
        );

        return res.status(200).json({
            message: "Data produk berhasil diambil",
            data: products
        });

    } catch (error) {
        console.error("ERROR GET PRODUCTS:", error);

        return res.status(500).json({
            message: "Gagal mengambil data produk"
        });
    }
};

// MENAMPILKAN DETAIL PRODUK
const getProductById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const [products] = await db.execute<Product[]>(
            `SELECT products.*, categories.nama_kategori
             FROM products
             JOIN categories ON products.id_category = categories.id_category
             WHERE products.id_product = ?`,
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                message: "Produk tidak ditemukan"
            });
        }

        return res.status(200).json({
            message: "Detail produk berhasil diambil",
            data: products[0]
        });

    } catch (error) {
        console.error("ERROR GET PRODUCT BY ID:", error);

        return res.status(500).json({
            message: "Gagal mengambil detail produk"
        });
    }
};

// MENAMBAHKAN PRODUK
const createProduct = async (req: Request, res: Response) => {
    try {
        const {
            id_category,
            nama_produk,
            deskripsi,
            harga,
            stok,
            kondisi
        } = req.body;

        if (!id_category || !nama_produk || !harga || stok === undefined || !kondisi) {
            return res.status(400).json({
                message: "Data produk wajib diisi"
            });
        }

        if (Number(harga) < 0 || Number(stok) < 0) {
            return res.status(400).json({
                message: "Harga dan stok tidak boleh negatif"
            });
        }

        let gambar: string | null = null;

        if (req.file) {
            const result = await new Promise<any>((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { folder: "oldroll/products" },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );

                stream.end(req.file!.buffer);
            });

            gambar = result.secure_url;
        }

        const [result] = await db.execute<ResultSetHeader>(
            `INSERT INTO products
            (id_category, nama_produk, deskripsi, harga, stok, kondisi, gambar)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                id_category,
                nama_produk,
                deskripsi || null,
                harga,
                stok,
                kondisi,
                gambar
            ]
        );

        return res.status(201).json({
            message: "Produk berhasil ditambahkan",
            id_product: result.insertId,
            gambar
        });

    } catch (error) {
        console.error("ERROR CREATE PRODUCT:", error);

        return res.status(500).json({
            message: "Gagal menambahkan produk"
        });
    }
};

// MENGUBAH PRODUK
const updateProduct = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const {
            id_category,
            nama_produk,
            deskripsi,
            harga,
            stok,
            kondisi
        } = req.body;

        const [existing] = await db.execute<Product[]>(
            "SELECT * FROM products WHERE id_product = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: "Produk tidak ditemukan"
            });
        }

        const oldImage = existing[0].gambar;
        let gambar = oldImage;

        if (req.file) {
            const result = await new Promise<any>((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { folder: "oldroll/products" },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );

                stream.end(req.file!.buffer);
            });

            gambar = result.secure_url;
        }

        await db.execute(
            `UPDATE products SET
            id_category = ?, nama_produk = ?, deskripsi = ?,
            harga = ?, stok = ?, kondisi = ?, gambar = ?
            WHERE id_product = ?`,
            [
                id_category,
                nama_produk,
                deskripsi || null,
                harga,
                stok,
                kondisi,
                gambar,
                id
            ]
        );

        return res.status(200).json({
            message: "Produk berhasil diubah",
            gambar
        });

    } catch (error) {
        console.error("ERROR UPDATE PRODUCT:", error);

        return res.status(500).json({
            message: "Gagal mengubah produk"
        });
    }
};

// MENGHAPUS PRODUK
const deleteProduct = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const [products] = await db.execute<Product[]>(
            "SELECT * FROM products WHERE id_product = ?",
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                message: "Produk tidak ditemukan"
            });
        }

        await db.execute(
            "DELETE FROM products WHERE id_product = ?",
            [id]
        );

        return res.status(200).json({
            message: "Produk berhasil dihapus"
        });

    } catch (error) {
        console.error("ERROR DELETE PRODUCT:", error);

        return res.status(500).json({
            message: "Gagal menghapus produk"
        });
    }
};

export {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
