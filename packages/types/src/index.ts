declare const brand: unique symbol;

export type Brand<Value, Name extends string> = Value & {
  readonly [brand]: Name;
};

export type TenantId = Brand<string, 'TenantId'>;
export type TenantSlug = Brand<string, 'TenantSlug'>;
