import { Invoice, InvoiceDetail } from "../invoice/invoice.entity";
import { caculationDiscountByTier } from "../membershipTier/membershipTier.caculator";
import { caculatorDiscountByPromotionAuto } from "../promotion/promotion.calculator";

export class OrderService {
    #promotionService;
    #productService;
    #toppingService;
    #customerService;
    #employeeService;
    #branchService;
    #invoiceService;
    #shiftService;
    constructor(promotionService, productService,
        toppingService, customerService,
        employeeService, branchService, invoiceService, shiftService) {
        this.#customerService = customerService;
        this.#productService = productService;
        this.#toppingService = toppingService;
        this.#promotionService = promotionService;
        this.#branchService = branchService;
        this.#employeeService = employeeService;
        this.#invoiceService = invoiceService;
        this.#shiftService = shiftService;
    }

    order = async (orderData) => {
        const {
            branchCode,
            employeeCode,
            shiftCode,
            customerPhone,
            promotionCode,
            paymentMethod,
            receivedAmount,
            items = []
        } = orderData;
        const productCodes = items.map(item => item.productCode);
        const toppingCodes = items.map(item => item.toppings.map(tp => tp.toppingCode)).flat();
        const sizeCodes = items.map(item => item.sizeCode);

        const [shift, branch, customer, promotion, products, toppings, sizes, employee]
            = await Promise.all(
                this.#shiftService.getByCode(shiftCode),
                this.#branchService.getByCode(branchCode),
                this.#customerService.getByPhone(customerPhone),
                this.#promotionService.getByCode(promotionCode),
                this.#productService.getByCodes(productCodes),
                this.#toppingService.getByCodes(toppingCodes),
                this.#productService.getProductSizeByCodes(sizeCodes),
                this.#employeeService.getByCode(employeeCode)
            );

        const invoiceDetals = [];
        let totalPrice = 0;
        items.forEach(item => {
            const product = products.find(p => p.code === item.productCode);
            const productPrice = product.getPriceForBranch(branchCode);
            const size = sizes.find(s => s.code === item.sizeCode);

            let extraPriceForSize = 0;
            let toppingPrice = 0;

            if (size) extraPriceForSize += size.extraPrice;

            item.toppings.forEach(rq => {
                const topping = toppings.find(tp => tp.code === tp.toppingCode);
                toppingPrice += topping.price * rq.quantity;
            });

            let totalPriceDetal = productPrice + extraPriceForSize + toppingPrice;

            const invoiceDetal = new InvoiceDetail({
                productId: product.id,
                sizeId: size.id,
                productCode: product.code,
                productName: product.name,
                sizeName: size.name,
                extraPrice: size.extraPrice,
                icePrecentage: item.icePrecentage,
                sugarPercentage: item.sugarPercentage,
                unitPrice: totalPriceDetal,
                quantity: item.quantity
            });
            invoiceDetals.push(invoiceDetal);
            totalPrice += totalPriceDetal;
        });
        const invoice = new Invoice({
            branchId: branch.id,
            shiftId: shift.id,
            employeeId: employee.id,
            customerId: customer.id,
            promotionId: promotion.id,
            detal: invoiceDetals
        });

        const resuit = await this.#promotionService.caculationDiscount(invoice,customer.membershipTier);

        invoice.discountAmount = resuit.discoundtAmount;
        invoice.appliedDiscountSource = resuit.appliedDiscountSource;

        const appliedPromotion = resuit.promotion;

        await Promise.all(this.#invoiceService.create(invoice);)
        await 

        this.#customerService.updateTier(customer);
    }

}