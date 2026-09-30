import { jest } from "@jest/globals";
import { ProductService } from "../../src/product/product.service.js";
import { Product } from "../../src/product/product.entity.js";
import { NotFoundError, ValidationError } from "../../src/error/AppError.js";

describe("ProductService Unit Tests", () => {
    let mockProductRepo;
    let mockCategoryRepo;
    let service;

    beforeEach(() => {
        mockProductRepo = {
            findByCode: jest.fn(),
            findWithPagination: jest.fn(),
            insert: jest.fn(),
            update: jest.fn(),
            updateStatusByCode: jest.fn(),
            deleteByCode: jest.fn(),
            updateRecipeOnly: jest.fn()
        };

        mockCategoryRepo = {
            findByCode: jest.fn()
        };

        service = new ProductService(mockProductRepo, mockCategoryRepo);
    });

    describe("getByCode", () => {
        test("Ném ValidationError nếu productCode truyền vào rỗng", async () => {
            await expect(service.getByCode("   ")).rejects.toThrow(ValidationError);
            expect(mockProductRepo.findByCode).not.toHaveBeenCalled();
        });

        test("Ném NotFoundError nếu không tìm thấy sản phẩm trong cơ sở dữ liệu", async () => {
            mockProductRepo.findByCode.mockResolvedValue(null);

            await expect(service.getByCode("PRD99999")).rejects.toThrow(NotFoundError);
            expect(mockProductRepo.findByCode).toHaveBeenCalledWith("PRD99999");
        });

        test("Trả về Product Entity đúng mã khi tìm thấy", async () => {
            const product = new Product({
                productCode: "PRD00001",
                productName: "Cà phê đen",
                price: 20000
            });
            mockProductRepo.findByCode.mockResolvedValue(product);

            const result = await service.getByCode("PRD00001");

            expect(result).toBeInstanceOf(Product);
            expect(result.productCode).toBe("PRD00001");
            expect(result.price).toBe(20000);
        });
    });

    describe("getPagination", () => {
        test("Tự động chuẩn hóa page và limit âm về giá trị mặc định", async () => {
            mockProductRepo.findWithPagination.mockResolvedValue({
                items: [],
                total: 0
            });

            const result = await service.getPagination({ page: -5, limit: -10 });

            expect(mockProductRepo.findWithPagination).toHaveBeenCalledWith(
                10,
                0,
                expect.objectContaining({ search: undefined })
            );
            expect(result.pagination.currentPage).toBe(1);
            expect(result.pagination.limit).toBe(10);
        });

        test("Tính đúng totalPages và offset khi có dữ liệu phân trang", async () => {
            const mockItems = [
                new Product({ productCode: "PRD00001" }),
                new Product({ productCode: "PRD00002" })
            ];

            mockProductRepo.findWithPagination.mockResolvedValue({
                items: mockItems,
                total: 25
            });

            const result = await service.getPagination({ page: 2, limit: 10 });

            expect(mockProductRepo.findWithPagination).toHaveBeenCalledWith(10, 10, expect.any(Object));
            expect(result.items).toHaveLength(2);
            expect(result.pagination.totalItems).toBe(25);
            expect(result.pagination.totalPages).toBe(3);
        });
    });

    describe("insert", () => {
        test("Ném ValidationError nếu categoryCode không tồn tại", async () => {
            mockCategoryRepo.findByCode.mockResolvedValue(null);

            const payload = {
                productCode: "PRD00001",
                productName: "Trà Đào",
                price: 30000,
                productType: "processed",
                categoryCode: "catInvalid"
            };

            await expect(service.insert(payload)).rejects.toThrow(ValidationError);
            expect(mockCategoryRepo.findByCode).toHaveBeenCalledWith("catInvalid");
            expect(mockProductRepo.insert).not.toHaveBeenCalled();
        });

        test("Thêm mới thành công khi categoryCode hợp lệ", async () => {
            mockCategoryRepo.findByCode.mockResolvedValue({ categoryCode: "CAT001" });

            const payload = {
                productCode: "PRD00001",
                productName: "Trà Đào Cam Sả",
                price: 35000,
                productType: "processed",
                categoryCode: "CAT001",
                sizes: [
                    { sizeName: "L", extraPrice: 5000, ingredientPercentage: 120 }
                ]
            };

            mockProductRepo.insert.mockResolvedValue(new Product(payload));

            const result = await service.insert(payload);

            expect(mockProductRepo.insert).toHaveBeenCalledTimes(1);
            expect(result.productCode).toBe("PRD00001");
            expect(result.sizes).toHaveLength(1);
        });
    });

    describe("update", () => {
        test("Ném NotFoundError nếu mã sản phẩm cần sửa không tồn tại", async () => {
            mockProductRepo.findByCode.mockResolvedValue(null);

            const payload = { productName: "Tên mới" };

            await expect(service.update("PRD99999", payload)).rejects.toThrow(NotFoundError);
            expect(mockProductRepo.update).not.toHaveBeenCalled();
        });

        test("Ném ValidationError nếu categoryCode cập nhật không tồn tại", async () => {
            const existing = new Product({ productCode: "PRD00001", productName: "Cũ" });
            mockProductRepo.findByCode.mockResolvedValue(existing);
            mockCategoryRepo.findByCode.mockResolvedValue(null);

            const payload = { categoryCode: "catInvalid" };

            await expect(service.update("PRD00001", payload)).rejects.toThrow(ValidationError);
            expect(mockProductRepo.update).not.toHaveBeenCalled();
        });

        test("Cập nhật thành công và giữ lại các giá trị cũ không bị ghi đè", async () => {
            const existing = new Product({
                productId: 1,
                productCode: "PRD00001",
                productName: "Tên Cũ",
                price: 20000,
                productType: "processed"
            });

            mockProductRepo.findByCode.mockResolvedValue(existing);
            mockProductRepo.update.mockResolvedValue(
                new Product({ ...existing.toRawObject(), price: 25000 })
            );

            const result = await service.update("PRD00001", { price: 25000 });

            expect(mockProductRepo.update).toHaveBeenCalledWith(
                "PRD00001",
                expect.objectContaining({
                    productName: "Tên Cũ",
                    price: 25000,
                    productType: "processed"
                })
            );
            expect(result.price).toBe(25000);
        });
    });

    describe("updateStatus", () => {
        test("Ném ValidationError nếu processingStatus không nằm trong whitelist", async () => {
            await expect(service.updateStatus("PRD00001", "invalidStatus")).rejects.toThrow(ValidationError);
            expect(mockProductRepo.updateStatusByCode).not.toHaveBeenCalled();
        });

        test("Cập nhật trạng thái thành công khi status hợp lệ", async () => {
            mockProductRepo.updateStatusByCode.mockResolvedValue(true);

            const result = await service.updateStatus("PRD00001", "available");

            expect(result).toBe(true);
            expect(mockProductRepo.updateStatusByCode).toHaveBeenCalledWith("PRD00001", "available");
        });
    });

    describe("updateRecipe", () => {
        test("Ném NotFoundError nếu sản phẩm không tồn tại khi sửa công thức", async () => {
            mockProductRepo.findByCode.mockResolvedValue(null);

            const recipePayload = {
                recipeDetails: [{ ingredientCode: "ING001", quantity: 10 }]
            };

            await expect(service.updateRecipe("PRD99999", recipePayload)).rejects.toThrow(NotFoundError);
            expect(mockProductRepo.updateRecipeOnly).not.toHaveBeenCalled();
        });

        test("Ném ValidationError nếu payload công thức thiếu recipeDetails", async () => {
            const payload = { recipeDetails: [] };

            await expect(service.updateRecipe("PRD00001", payload)).rejects.toThrow(ValidationError);
            expect(mockProductRepo.updateRecipeOnly).not.toHaveBeenCalled();
        });

        test("Cập nhật công thức thành công khi dữ liệu hợp lệ", async () => {
            const existing = new Product({ productCode: "PRD00001" });
            mockProductRepo.findByCode.mockResolvedValue(existing);

            const recipePayload = {
                recipeDetails: [{ ingredientCode: "ING001", quantity: 15 }]
            };

            const updatedProduct = new Product({
                productCode: "PRD00001",
                recipe: { recipeDetails: recipePayload.recipeDetails }
            });

            mockProductRepo.updateRecipeOnly.mockResolvedValue(updatedProduct);

            const result = await service.updateRecipe("PRD00001", recipePayload);

            expect(mockProductRepo.updateRecipeOnly).toHaveBeenCalledWith("PRD00001", recipePayload);
            expect(result.recipe.recipeDetails).toHaveLength(1);
        });
    });

    describe("delete", () => {
        test("Ném NotFoundError nếu mã sản phẩm cần xóa không tồn tại", async () => {
            mockProductRepo.deleteByCode.mockResolvedValue(false);

            await expect(service.delete("PRD99999")).rejects.toThrow(NotFoundError);
            expect(mockProductRepo.deleteByCode).toHaveBeenCalledWith("PRD99999");
        });

        test("Xóa mềm thành công khi tìm thấy mã sản phẩm", async () => {
            mockProductRepo.deleteByCode.mockResolvedValue(true);

            const result = await service.delete("PRD00001");

            expect(result).toBe(true);
            expect(mockProductRepo.deleteByCode).toHaveBeenCalledWith("PRD00001");
        });
    });
});