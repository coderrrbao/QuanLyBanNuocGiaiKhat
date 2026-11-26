import { NotImplementedException } from '@nestjs/common';

export abstract class NotImplementedService {
  protected constructor(private readonly feature: string) {}

  notImplemented(action: string): never {
    throw new NotImplementedException(`${this.feature}.${action} chưa được triển khai.`);
  }
}
