import { InvoiceService } from './invoice.service.js';

const invoiceService = new InvoiceService();

export class InvoiceController {
    getInvoicesByCurrentShift = async (req, res, next) => {
        try {

            const shiftId = req.query.shiftId || req.user.currentShiftId;

            if (!shiftId) {
                return res.status(400).json({
                    success: false,
                    message: 'Không tìm thấy ca làm việc hiện tại của nhân viên.'
                });
            }

            const invoices = await invoiceService.getInvoicesByShift(Number(shiftId));

            return res.status(200).json({
                success: true,
                total: invoices.length,
                data: invoices
            });
        } catch (error) {
            next(error);
        }
    };

    getAllInvoices = async (req, res, next) => {
        try {
            const { page = 1, limit = 20, fromDate, toDate, employeeId, shiftId, status } = req.query;

            const result = await invoiceService.getAllInvoices({
                page: Number(page),
                limit: Number(limit),
                fromDate: fromDate,
                toDate: toDate,
                employeeId: employeeId,
                shiftId: shiftId,
                status
            });

            return res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination
            });
        } catch (error) {
            next(error);
        }
    };

    getInvoiceByCode = async (req, res, next) => {
        try {
            const { invoiceCode } = req.params;
            const invoice = await invoiceService.getByCode(invoiceCode);

            if (!invoice) {
                return res.status(404).json({
                    success: false,
                    message: `Không tìm thấy hóa đơn: ${invoiceCode}`
                });
            }

            return res.status(200).json({
                success: true,
                data: invoice
            });
        } catch (error) {
            next(error);
        }
    };

    create = async (req, res, next) => {
        try {
            const result = await invoiceService.createInvoice(req.body, req.user);
            return res.status(201).json({
                success: true,
                message: 'Tạo hóa đơn thành công',
                data: result
            });
        } catch (error) {
            next(error);
        }
    };

    updateInvoice = async (req, res, next) => {
        try {
            const { invoiceCode } = req.params;
            const result = await invoiceService.updateInvoice(invoiceCode, req.body);
            return res.status(200).json({
                success: true,
                message: 'Cập nhật hóa đơn thành công',
                data: result
            });
        } catch (error) {
            next(error);
        }
    };

    deleteInvoice = async (req, res, next) => {
        try {
            const { invoiceCode } = req.params;
            await invoiceService.cancelInvoice(
                invoiceCode,
                req.body?.cancelReason ?? null,
                req.user?.employeeId ?? null
            );
            return res.status(200).json({
                success: true,
                message: 'Hủy/Xóa hóa đơn thành công'
            });
        } catch (error) {
            next(error);
        }
    };
}