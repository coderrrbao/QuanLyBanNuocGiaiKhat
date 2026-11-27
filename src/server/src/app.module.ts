import { Module } from '@nestjs/common';
import { BranchModule } from './modules/branch/branch.module.js';
import { CustomerModule } from './modules/customer/customer.module.js';
import { EmployeeModule } from './modules/employee/employee.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { InvoiceModule } from './modules/invoice/invoice.module.js';
import { CommonModule } from './common/common.module.js';
import { DatabaseModule } from './database/database.module.js';
import { MembershipTierModule } from './modules/membership-tier/membership-tier.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { ProductModule } from './modules/product/product.module.js';
import { PromotionModule } from './modules/promotion/promotion.module.js';
import { RoleModule } from './modules/role/role.module.js';
import { ShiftModule } from './modules/shift/shift.module.js';
import { ToppingModule } from './modules/topping/topping.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UserModule } from './modules/user/user.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { CounterInventoryModule } from './modules/counter-inventory/counter-inventory.module.js';
import { SemiProductBatchModule } from './modules/semi-product-batch/semi-product-batch.module.js';
import { OperatingExpenseModule } from './modules/operating-expense/operating-expense.module.js';
import { PayrollModule } from './modules/payroll/payroll.module.js';

@Module({
  imports: [
    CommonModule,
    DatabaseModule,
    AuthModule,
    UserModule,
    CatalogModule,
    InventoryModule,
    CounterInventoryModule,
    SemiProductBatchModule,
    OperatingExpenseModule,
    PayrollModule,
    HealthModule,
    BranchModule,
    CustomerModule,
    EmployeeModule,
    InvoiceModule,
    MembershipTierModule,
    OrderModule,
    ProductModule,
    PromotionModule,
    RoleModule,
    ShiftModule,
    ToppingModule,
  ],
})
export class AppModule {}
