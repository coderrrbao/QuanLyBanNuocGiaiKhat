export class PosPinLoginAttempt {
  client_key!: string;
  failed_attempts!: number;
  locked_until!: Date | string | null;
  updated_at!: Date | string;
}
