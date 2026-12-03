import { Request, Response } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/dbCloudinary";
import cloudinary from "../config/cloudinaryConfig";

interface Product extends RowDataPacket {
    id_product: number;
    harga: number;
    stok: number;
}

interface Order extends RowDataPacket {
    id_order: number;
    id_user: number;
    status_pesanan: string;
    metode_pembayaran: string;
}

// Membuat pesanan
const createOrder = async (req: Request, res: Response) => {
    const connection = await db.getConnection();

    try {
        const { alamat_pengiriman, metode_pembayaran, items } = req.body;
        const id_user = req.user!.id_user;

        if (!alamat_pengiriman || !metode_pembayaran || !items) {
            return res.status(400).json({
                message: "Data pesanan wajib diisi"
            });
        }

        if (!["Transfer", "COD"].includes(metode_pembayaran)) {
            return res.status(400).json({
                message: "Metode pembayaran tidak valid"
            });
        }

        const orderItems = typeof items === "string"
            ? JSON.parse(items)
            : items;

        if (!Array.isArray(orderItems) || orderItems.length === 0) {
            return res.status(400).json({
                message: "Produk pesanan wajib diisi"
            });
        }

        await connection.beginTransaction();

        let totalHarga = 0;
        const detailPesanan = [];

        for (const item of orderItems) {
            const jumlah = Number(item.jumlah);
            const id_product = Number(item.id_product);

            if (
                !Number.isInteger(id_product) ||
                !Number.isInteger(jumlah) ||
                jumlah <= 0
            ) {
                throw new Error("Data produk atau jumlah tidak valid");
            }

            const [products] = await connection.execute<Product[]>(
                "SELECT * FROM products WHERE id_product = ? FOR UPDATE",
                [id_product]
            );

            if (products.length === 0) {
                throw new Error("Produk tidak ditemukan");
            }

            const product = products[0];

            if (product.stok < jumlah) {
                throw new Error(`Stok ${product.id_product} tidak mencukupi`);
            }

            const subtotal = Number(product.harga) * jumlah;
            totalHarga += subtotal;

            detailPesanan.push({
                id_product,
                jumlah,
                harga: product.harga
            });

            await connection.execute(
                "UPDATE products SET stok = stok - ? WHERE id_product = ?",
                [jumlah, id_product]
            );
        }

        const [orderResult] = await connection.execute<ResultSetHeader>(
            `INSERT INTO orders
            (id_user, alamat_pengiriman, metode_pembayaran, total_harga)
            VALUES (?, ?, ?, ?)`,
            [id_user, alamat_pengiriman, metode_pembayaran, totalHarga]
        );

        for (const detail of detailPesanan) {
            await connection.execute(
                `INSERT INTO order_details
                (id_order, id_product, jumlah, harga)
                VALUES (?, ?, ?, ?)`,
                [
                    orderResult.insertId,
                    detail.id_product,
                    detail.jumlah,
                    detail.harga
                ]
            );
        }

        await connection.commit();

        return res.status(201).json({
            message: "Pesanan berhasil dibuat",
            id_order: orderResult.insertId,
            total_harga: totalHarga
        });

    } catch (error) {
        await connection.rollback();

        return res.status(400).json({
            message: error instanceof Error
                ? error.message
                : "Gagal membuat pesanan"
        });

    } finally {
        connection.release();
    }
};

// Melihat daftar pesanan
const getOrders = async (req: Request, res: Response) => {
    try {
        let query = `
            SELECT orders.*, users.nama, users.email
            FROM orders
            JOIN users ON orders.id_user = users.id_user
        `;

        let params: number[] = [];

        if (req.user?.role !== "admin") {
            query += " WHERE orders.id_user = ?";
            params = [req.user!.id_user];
        }

        query += " ORDER BY orders.created_at DESC";

        const [orders] = await db.execute(query, params);

        return res.status(200).json({
            message: "Data pesanan berhasil diambil",
            data: orders
        });

    } catch (error) {
        return res.status(500).json({
            message: "Gagal mengambil data pesanan"
        });
    }
};

// Mengubah status pesanan (admin)
const updateOrderStatus = async (req: Request, res: Response) => {
    const connection = await db.getConnection();

    try {
        const { id } = req.params;
        const { status_pesanan } = req.body;

        const statuses = [
            "Pending",
            "Diproses",
            "Dikirim",
            "Selesai",
            "Dibatalkan"
        ];

        if (!statuses.includes(status_pesanan)) {
            return res.status(400).json({
                message: "Status pesanan tidak valid"
            });
        }

        await connection.beginTransaction();

        // Mengambil pesanan dan mengunci datanya
        const [orders] = await connection.execute<any[]>(
            "SELECT * FROM orders WHERE id_order = ? FOR UPDATE",
            [id]
        );

        if (orders.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Pesanan tidak ditemukan"
            });
        }

        const order = orders[0];

        if (order.status_pesanan === "Dibatalkan") {
            await connection.rollback();

            return res.status(400).json({
                message: "Pesanan yang sudah dibatalkan tidak dapat diubah"
            });
        }

        if (status_pesanan === "Dibatalkan") {
            // Mengambil detail produk dalam pesanan
            const [details] = await connection.execute<any[]>(
                "SELECT * FROM order_details WHERE id_order = ?",
                [id]
            );

            // Mengembalikan stok produk
            for (const detail of details) {
                await connection.execute(
                    "UPDATE products SET stok = stok + ? WHERE id_product = ?",
                    [detail.jumlah, detail.id_product]
                );
            }
        }

        // Memperbarui status pesanan
        await connection.execute(
            "UPDATE orders SET status_pesanan = ? WHERE id_order = ?",
            [status_pesanan, id]
        );

        await connection.commit();

        return res.status(200).json({
            message: "Status pesanan berhasil diubah",
            status_pesanan
        });

    } catch (error) {
        await connection.rollback();

        return res.status(500).json({
            message: "Gagal mengubah status pesanan"
        });

    } finally {
        connection.release();
    }
};


// Upload bukti pembayaran
const uploadPaymentProof = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const id_user = req.user!.id_user;

        if (!req.file) {
            return res.status(400).json({
                message: "Bukti pembayaran wajib diunggah"
            });
        }

        // Memastikan pesanan milik customer yang login
        const [orders] = await db.execute<any[]>(
            `SELECT * FROM orders
             WHERE id_order = ? AND id_user = ?`,
            [id, id_user]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Pesanan tidak ditemukan"
            });
        }

        if (orders[0].status_pesanan !== "Pending") {
            return res.status(400).json({
                message: "Bukti pembayaran hanya bisa diunggah untuk pesanan Pending"
            });
        }

        // Upload gambar ke Cloudinary
        const imageUrl: string = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "oldroll/payment-proofs",
                    resource_type: "image"
                },
                (error, result) => {
                    if (error || !result) {
                        reject(error || new Error("Upload gagal"));
                    } else {
                        resolve(result.secure_url);
                    }
                }
            );

            stream.end(req.file!.buffer);
        });

        // Menyimpan URL gambar ke database
        await db.execute(
            "UPDATE orders SET bukti_pembayaran = ? WHERE id_order = ?",
            [imageUrl, id]
        );

        return res.status(200).json({
            message: "Bukti pembayaran berhasil diunggah",
            bukti_pembayaran: imageUrl
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Gagal mengunggah bukti pembayaran"
        });
    }
};

export {
    createOrder,
    getOrders,
    updateOrderStatus,
    uploadPaymentProof
};